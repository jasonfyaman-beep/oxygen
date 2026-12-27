// Connects the engine to Telegram using plain fetch. It asks Telegram for new messages (long polling),
// so it runs on a laptop with no website, no server and no cost.
// The Oxygen app (app-server.js) shares this file's data and engine, so a text and a tap do the same thing.
import { randomBytes } from 'node:crypto';
import jpeg from 'jpeg-js';
import { Oxygen, newUser } from '../core/engine.js';
import { local } from '../core/time.js';
import { shrink } from '../core/photo.js';
import { view, entry, remember } from '../core/view.js';

const dots = (w) => `${'●'.repeat(w.mine)}${'○'.repeat(6 - w.mine)}  +  ${'●'.repeat(w.friend)}${'○'.repeat(2 - w.friend)}`;

export function makeBot({ token, store, ai, now = Date.now, api = 'https://api.telegram.org', tz = 'America/New_York', maxUsers = 20, cards = null, log = console.log }) {
  const db = store.data; db.logs ??= {};
  let me = null, stopped = false, appUrl = null;
  const fromApp = new Set(); // people whose current message was typed in the app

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

  // Send a picture we made or were given, not one Telegram already has.
  async function upload(chat, jpg, extra = {}) {
    const f = new FormData(); f.set('chat_id', String(chat)); f.set('photo', new Blob([jpg], { type: 'image/jpeg' }), 'oxygen.jpg');
    for (const [k, v] of Object.entries(extra)) if (v !== undefined) f.set(k, typeof v === 'string' ? v : JSON.stringify(v));
    let r; try { r = await (await fetch(`${api}/bot${token}/sendPhoto`, { method: 'POST', body: f })).json(); } catch { throw new Error('sendPhoto: cannot reach Telegram'); }
    if (!r.ok) throw new Error(`sendPhoto: ${r.description}`);
    return r.result;
  }
  const kept = new Map(); // the last few photos, so a card or the app doesn't fetch them twice
  async function picture(ref) {
    if (!ref) return null; if (kept.has(ref)) return kept.get(ref);
    const f = await call('getFile', { file_id: ref }), r = await fetch(`${api}/file/bot${token}/${f.file_path}`); if (!r.ok) return null;
    const b = Buffer.from(await r.arrayBuffer()); kept.set(ref, b); if (kept.size > 40) kept.delete(kept.keys().next().value); return b;
  }
  // The morning ask, the fact check and the win go out as designed cards. Anything that fails goes out as plain words.
  async function card(m) {
    if (!cards || m.to !== 'me' || m.user.hold) return null;
    const u = m.user, today = () => local(now(), u.tz).date, b64 = async (ref) => (await picture(ref).catch(() => null))?.toString('base64') ?? null;
    try {
      if (m.kind === 'ask') return cards.ask(u, ox.step(u, u.days[today()]), today());
      if (m.kind === 'check') return cards.check(u, m.check, await Promise.all(m.check.exhibits.map((w) => b64(w.photo))));
      if (m.kind === 'win') { const w = u.wins.at(-1), p = await b64(w.photo); return p && cards.win(u, w, p); }
    } catch (e) { log('card failed, sending words instead:', e.message); }
    return null;
  }

  const ox = new Oxygen({
    ai, now,
    inviteLink: (u) => { const t = randomBytes(9).toString('base64url'); db.bonds[t] = u.id; return `https://t.me/${me.username}?start=bond_${t}`; },
    // Telegram keeps the picture. We only store its id. A photo from the app is posted to the chat first, so it has one.
    keepPhoto: async (p, u) => { if (p.ref) return p.ref; const s = await upload(u.id, p.jpg, { caption: 'Sent from the app.', disable_notification: 'true' }); const ref = s.photo.at(-1).file_id; kept.set(ref, p.jpg); return ref; },
    dropPhotos: async (u, p) => {
      if (p) return p.messageId && void (await call('deleteMessage', { chat_id: u.id, message_id: p.messageId }).catch(() => {}));
      for (const [t, id] of Object.entries(db.bonds)) if (id === u.id) delete db.bonds[t];
      for (const [c, id] of Object.entries(db.friendOf)) if (id === u.id) delete db.friendOf[c];
    },
    async send(m) {
      const chat = m.to === 'friend' ? m.user.friend?.id : m.user.id;
      if (!chat) return;
      if (m.to === 'me') remember(db.logs[m.user.id] ??= [], entry(m.user, m, now()));
      if (m.to === 'me' && fromApp.has(m.user.id) && !m.first && m.kind !== 'safety') return; // they're looking at the app, so the answer is already there
      const text = m.atom ? `${m.text}\n${dots(m.atom)}` : m.text;
      const keys = m.buttons ? { keyboard: m.buttons.map((b) => [{ text: b }]), one_time_keyboard: true, resize_keyboard: true } : { remove_keyboard: true };
      try {
        const pics = (m.album || []).filter((a) => a.photo), made = text.length <= 1024 ? await card(m) : null;
        if (made) return void (await upload(chat, made, { caption: text, reply_markup: appUrl ? { inline_keyboard: [[{ text: 'Open Oxygen', web_app: { url: appUrl } }]] } : { remove_keyboard: true } }));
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
    kept.set(big.file_id, buf); return { ...readPhoto(buf), ref: big.file_id, messageId: msg.message_id };
  }
  function readPhoto(buf) {
    const img = jpeg.decode(buf, { useTArray: true, maxMemoryUsageInMB: 128 });
    return { gray: shrink(img.data, img.width, img.height), image: { base64: buf.toString('base64'), type: 'image/jpeg' }, jpg: buf };
  }

  // What they said goes in the app's chat too. Anything that sounded serious is not written down.
  async function typed(u, text) {
    const line = remember(db.logs[u.id] ??= [], { who: 'me', kind: 'text', text: text.slice(0, 300), at: now() });
    await ox.text(u, text);
    if (!u.deleted && u.hold) db.logs[u.id] = (db.logs[u.id] ?? []).filter((e) => e !== line);
  }
  async function sentPhoto(u, p) {
    const line = remember(db.logs[u.id] ??= [], { who: 'me', kind: 'photo', at: now() }), n = u.wins.length;
    await ox.photo(u, p); if (u.wins.length > n) line.day = u.wins.at(-1).date;
  }
  async function openApp(id) {
    if (!appUrl) return void (await call('sendMessage', { chat_id: id, text: 'The app is open on the computer Oxygen runs on. Its window has the link.' }));
    await call('sendMessage', { chat_id: id, text: 'Your record, your photos, and this chat.', reply_markup: { inline_keyboard: [[{ text: 'Open Oxygen', web_app: { url: appUrl } }]] } });
  }
  const gone = (id) => { delete db.users[id]; delete db.logs[id]; kept.clear(); };
  const inApp = (id, job) => { const u = db.users[id]; return u && lane(u.id, async () => { const who = u.id; fromApp.add(who); try { await job(u); if (u.deleted) gone(who); } finally { fromApp.delete(who); } }); };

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
    if (/^\/?app$/i.test(text.trim())) return openApp(id);
    return lane(id, async () => {
      if (msg.photo) {
        await call('sendChatAction', { chat_id: id, action: 'typing' }).catch(() => {});
        if (text) await ox.text(own, text); // read the caption too: it can hold something serious
        if (db.users[id] && !own.deleted) await sentPhoto(own, await getPhoto(msg));
      } else if (msg.document || msg.video || msg.voice || msg.sticker) {
        await call('sendMessage', { chat_id: id, text: 'Send it as a normal photo, not a file.' });
      } else await typed(own, text);
      if (own.deleted) gone(id);
    });
  }

  return {
    ox, handle,
    // What the app is allowed to do, always for one signed-in person.
    app: {
      state: (id) => (db.users[id] ? view(db.users[id], now(), db.logs[id] ?? [], (w) => (w.photo ? w.date : null)) : null),
      say: (id, text) => inApp(id, (u) => typed(u, text)),
      photo: (id, jpg) => inApp(id, (u) => sentPhoto(u, readPhoto(jpg))),
      picture: (id, date) => picture(db.users[id]?.wins.find((w) => w.date === date)?.photo),
    },
    // Puts an "Open Oxygen" button in the chat. Telegram needs a secure web address for this.
    async setAppUrl(url) { appUrl = url; await call('setChatMenuButton', { menu_button: url ? { type: 'web_app', text: 'Open Oxygen', web_app: { url } } : { type: 'default' } }); },
    people: () => Object.values(db.users).map((u) => ({ id: u.id, name: u.name })),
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
