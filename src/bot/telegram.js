// Connects the engine to Telegram using plain fetch. It asks Telegram for new messages (long polling),
// so it runs on a laptop with no website, no server and no cost.
import { randomBytes } from 'node:crypto';
import jpeg from 'jpeg-js';
import { Oxygen, newUser } from '../core/engine.js';
import { shrink } from '../core/photo.js';

const dots = (w) => `${'●'.repeat(w.mine)}${'○'.repeat(6 - w.mine)}  +  ${'●'.repeat(w.friend)}${'○'.repeat(2 - w.friend)}`;

export function makeBot({ token, store, ai, now = Date.now, api = 'https://api.telegram.org', tz = 'America/New_York', maxUsers = 20, log = console.log }) {
  const db = store.data;
  let me = null, stopped = false;

  async function call(method, body, tries = 3) {
    for (let i = 1; ; i++) {
      let r;
      try {
        r = await (await fetch(`${api}/bot${token}/${method}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })).json();
      } catch (e) {
        if (i >= tries) throw new Error(`${method}: cannot reach Telegram`); // never print the URL, it holds the token
        await sleep(500 * i); continue;
      }
      if (r.ok) return r.result;
      if (r.error_code === 429 && i < tries) { await sleep((r.parameters?.retry_after ?? 1) * 1000); continue; }
      throw new Error(`${method}: ${r.description}`);
    }
  }

  const ox = new Oxygen({
    ai, now,
    inviteLink: (u) => { const t = randomBytes(9).toString('base64url'); db.bonds[t] = u.id; return `https://t.me/${me.username}?start=bond_${t}`; },
    keepPhoto: async (p) => p.ref, // Telegram keeps the picture. We only store its id.
    dropPhotos: async (u, p) => {
      if (p) return void (await call('deleteMessage', { chat_id: u.id, message_id: p.messageId }).catch(() => {}));
      for (const [t, id] of Object.entries(db.bonds)) if (id === u.id) delete db.bonds[t];
      for (const [c, id] of Object.entries(db.friendOf)) if (id === u.id) delete db.friendOf[c];
    },
    async send(m) {
      const chat = m.to === 'friend' ? m.user.friend?.id : m.user.id;
      if (!chat) return;
      const text = m.atom ? `${m.text}\n${dots(m.atom)}` : m.text;
      const keys = m.buttons ? { keyboard: m.buttons.map((b) => [{ text: b }]), one_time_keyboard: true, resize_keyboard: true } : { remove_keyboard: true };
      try {
        const pics = (m.album || []).filter((a) => a.photo);
        if (m.photo) await call('sendPhoto', { chat_id: chat, photo: m.photo, caption: text });
        else {
          const sent = await call('sendMessage', { chat_id: chat, text, reply_markup: keys });
          if (m.to === 'friend') db.friendMsgs[`${chat}:${sent.message_id}`] = 1;
        }
        if (pics.length === 1) await call('sendPhoto', { chat_id: chat, photo: pics[0].photo, caption: pics[0].text });
        if (pics.length > 1) await call('sendMediaGroup', { chat_id: chat, media: pics.map((a) => ({ type: 'photo', media: a.photo, caption: a.text })) });
      } catch (e) { log('send failed:', e.message); if (/blocked by the user/.test(e.message)) { if (m.to === 'friend') m.user.friend.ok = false; else m.user.paused = true; } }
    },
  });

  // One thing at a time per person, so a photo and a timer can't trip over each other.
  const lanes = new Map();
  const lane = (id, job) => {
    const next = (lanes.get(id) ?? Promise.resolve()).then(job).catch((e) => log('error:', e.message)).then(() => store.save());
    lanes.set(id, next); return next;
  };

  async function getPhoto(msg) {
    const big = msg.photo.at(-1), pick = msg.photo.filter((p) => Math.max(p.width, p.height) <= 1300).at(-1) ?? big;
    const f = await call('getFile', { file_id: pick.file_id });
    const buf = Buffer.from(await (await fetch(`${api}/file/bot${token}/${f.file_path}`)).arrayBuffer());
    const img = jpeg.decode(buf, { useTArray: true, maxMemoryUsageInMB: 128 });
    return { gray: shrink(img.data, img.width, img.height), image: { base64: buf.toString('base64'), type: 'image/jpeg' }, ref: big.file_id, messageId: msg.message_id };
  }

  async function handle(msg) {
    if (msg.chat?.type !== 'private') return; // never in groups
    const id = msg.chat.id, text = msg.text ?? msg.caption ?? '';

    const bond = text.match(/^\/start bond_([\w-]+)$/);
    if (bond) {
      const u = db.users[db.bonds[bond[1]]];
      if (!u?.friend || u.id === id) return void (await call('sendMessage', { chat_id: id, text: `That invite doesn't work. Ask for a new one.` }));
      delete db.bonds[bond[1]]; // each link works once
      u.friend.id = id; db.friendOf[id] = u.id;
      return lane(u.id, () => ox.friendText(u, 'hello'));
    }

    const pal = db.users[db.friendOf[id]], own = db.users[id];
    const replying = msg.reply_to_message && db.friendMsgs[`${id}:${msg.reply_to_message.message_id}`];
    if (pal && (!own || !pal.friend?.ok || replying) && !(text === '/start' && pal.friend?.ok)) {
      if (!text) return void (await call('sendMessage', { chat_id: id, text: 'Text only, please.' }));
      return lane(pal.id, () => ox.friendText(pal, text));
    }

    if (!own) {
      if (Object.keys(db.users).length >= maxUsers) return void (await call('sendMessage', { chat_id: id, text: 'Oxygen is full right now. Try again later.' }));
      const u = db.users[id] = newUser({ id, tz });
      return lane(id, () => ox.begin(u));
    }
    return lane(id, async () => {
      if (msg.photo) {
        await call('sendChatAction', { chat_id: id, action: 'typing' }).catch(() => {});
        if (text) await ox.text(own, text); // read the caption too: it can hold something serious
        if (db.users[id] && !own.deleted) await ox.photo(own, await getPhoto(msg));
      } else if (msg.document || msg.video || msg.voice || msg.sticker) {
        await call('sendMessage', { chat_id: id, text: 'Send it as a normal photo, not a file.' });
      } else await ox.text(own, text);
      if (own.deleted) delete db.users[id];
    });
  }

  return {
    ox, handle,
    async tick() { await Promise.all(Object.values(db.users).map((u) => lane(u.id, () => ox.tick(u)))); },
    async poll(wait = 25) {
      const ups = await call('getUpdates', { offset: db.offset, timeout: wait, allowed_updates: ['message'] });
      if (ups.length) db.offset = ups.at(-1).update_id + 1;
      await Promise.all(ups.map((up) => up.message && handle(up.message).catch((e) => log('error:', e.message))));
      if (ups.length) store.save();
      return ups.length;
    },
    async start() {
      me = await call('getMe', {});
      log(`Oxygen is running as @${me.username}. Leave this window open. Press Ctrl+C to stop.`);
      return me;
    },
    async run() {
      await this.start();
      const timer = setInterval(() => this.tick(), 30000);
      await this.tick();
      while (!stopped) { try { await this.poll(); } catch (e) { log(e.message); await sleep(5000); } }
      clearInterval(timer);
    },
    stop() { stopped = true; },
  };
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
