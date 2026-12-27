// Oxygen's brain. No network and no clock of its own, so the same file runs the Telegram bot,
// the web demo, and thousands of simulated teens in the tests.
import { local, canPing, toMin, addDays, weekOf, clock } from './time.js';
import { say } from './copy.js';
import { soundsDangerous, checkConsequence, friendLineIsOk, taskIsOk, SAFE_CONSEQUENCES } from './safety.js';
import { PRESETS, preset, basicLadder } from './ladder.js';
import { fingerprint, distance, isBlank } from './photo.js';
import { week } from './atom.js';
import { lookFor } from './looks.js';
import { ruleClaim, factCheck, showWork } from './claims.js';

export const WAIT = { callout: 30, alert: 30, hardAlert: 60, fastSeconds: 12 };
const EVENING = 19 * 60, CLOSE = 21 * 60 + 30, MIN = 60000;
// Very strict on purpose: the same bed from the same spot on two different days should NOT match.
export const SAME_PHOTO = 6; // out of 256
const FULL = 0, SMALL = 1, TINY = 2;

export function newUser(o = {}) {
  return {
    id: o.id ?? 'me', name: o.name ?? 'You', tz: o.tz ?? 'America/New_York',
    ladder: o.ladder ?? preset('bed'),
    askMin: toMin(o.askAt ?? '06:50'), weekendMin: toMin(o.weekendAt ?? '09:00'),
    quiet: { from: '22:30', to: '06:30' }, school: o.school === undefined ? { days: [1, 2, 3, 4, 5], from: '08:00', to: '14:30' } : o.school,
    consequence: o.consequence ?? SAFE_CONSEQUENCES[0], gentleUntil: 0,
    friend: o.friend ? { name: o.friend, id: o.friendId ?? 'friend', ok: o.friendOk ?? true } : null,
    setup: o.setup ?? null, paused: false, hold: null,
    days: {}, wins: [], cheers: [], lines: [], rests: [], later: [], notes: [], wantNote: 0, lastCheck: null,
  };
}

export class Oxygen {
  // send({to:'me'|'friend', text, buttons?, photo?, album?, check?, look?, kind, user})
  constructor({ ai = null, send, now = Date.now, keepPhoto = async (p) => p?.ref ?? null, dropPhotos = async () => {}, inviteLink = () => '' }) {
    Object.assign(this, { ai, sendRaw: send, now, keepPhoto, dropPhotos, inviteLink });
  }

  // ---- the one gate every message goes through ----
  // `first: true` means Oxygen is starting the conversation, not replying.
  async emit(u, m) {
    const first = !!m.first;
    if (m.to === 'friend' && !u.friend?.ok && m.kind !== 'invite') return false;
    if (first) {
      if (u.hold && m.kind !== 'safety') return false;
      if (u.paused) return false;
      if (!canPing(u, this.now())) return false;
    }
    await this.sendRaw({ ...m, user: u });
    return true;
  }
  me(u, kind, text, extra = {}) { return this.emit(u, { to: 'me', kind, text, ...extra }); }

  today(u) {
    const t = local(this.now(), u.tz);
    if (!u.days[t.date]) {
      const p1 = u.days[addDays(t.date, -1)], p2 = u.days[addDays(t.date, -2)];
      const rung = this.gentle(u) ? TINY : p1?.status === 'missed' && p2?.status === 'missed' ? SMALL : FULL;
      u.days[t.date] = { date: t.date, stage: 'new', status: 'open', rung, askedAt: null, calledAt: null, hard: null, tries: 0, hand: false, told: false, pauses: 0 };
    }
    return { t, d: u.days[t.date] };
  }
  // For three days after a serious message: tiny tasks, no call-outs, no alerts, no consequence.
  gentle(u) { return this.now() < u.gentleUntil; }
  comeBack(u) { if (u.hold) u.gentleUntil = this.now() + 3 * 24 * 60 * MIN; u.hold = null; u.paused = false; }
  step(u, d) { return u.ladder.steps[d.rung]; }

  // ---- called about once a minute ----
  async tick(u) {
    if (u.setup) return;
    const { t, d } = this.today(u);
    for (const old of Object.values(u.days)) {
      if (old.date < t.date && old.status === 'open') old.status = old.askedAt ? 'missed' : 'off';
    }
    if (u.hold) {
      if (!u.hold.checked && this.now() - u.hold.since > 20 * 60 * MIN) {
        if (await this.me(u, 'safety', say.safetyNext(), { first: true })) u.hold.checked = true;
      }
      return;
    }
    if (u.paused) return;
    while (u.later.length && canPing(u, this.now())) await this.emit(u, { ...u.later.shift(), first: true });

    if (d.status !== 'open') return;
    const since = (ts) => (this.now() - ts) / MIN;
    const askMin = t.dow === 0 || t.dow === 6 ? u.weekendMin : u.askMin;
    const tiny = u.ladder.steps[TINY];

    if (d.stage === 'new') {
      if (t.min < askMin || t.min >= EVENING) return;
      if (await this.me(u, 'ask', this.gentle(u) ? say.askGentle(tiny) : say.ask(u, this.step(u, d), t.date, d.rung), { first: true })) { d.stage = 'asked'; d.askedAt = this.now(); }
    } else if (d.stage === 'asked') {
      if (since(d.askedAt) < WAIT.callout || !canPing(u, this.now())) return;
      const step = this.step(u, d), hard = !!d.hard || this.gentle(u);
      d.stage = 'called'; d.calledAt = this.now(); d.rung = TINY;
      const askedMin = local(d.askedAt, u.tz).min;
      let text = hard ? say.nudge(u, { tiny }) : null;
      if (!text && this.ai) text = await this.ai.callout({ name: u.name, step, tiny, asked: clock(askedMin), now: clock(t.min), wins: week(u, t.date).mine, lastWin: u.wins.at(-1)?.date });
      await this.me(u, hard ? 'nudge' : 'callout', text ?? say.callout(u, { step, tiny, askedMin, nowMin: t.min }, t.date), { first: true });
    } else if (d.stage === 'called') {
      if (since(d.calledAt) < (d.hard ? WAIT.hardAlert : WAIT.alert) || !canPing(u, this.now())) return;
      d.stage = 'told';
      if (this.gentle(u)) return;
      d.told = await this.emit(u, { to: 'friend', kind: 'alert', text: say.friendSkip(u), first: true });
      await this.me(u, 'consequence', say.told(u, d.told), { first: true });
    } else if (d.stage === 'told') {
      if (t.min < EVENING) return;
      d.stage = 'evening';
      if (since(d.calledAt) > 120 && !this.gentle(u)) await this.me(u, 'evening', say.evening(u, { tiny }), { first: true });
    }
    if (t.min >= CLOSE && d.askedAt && d.status === 'open') {
      d.status = this.gentle(u) ? 'off' : 'missed'; d.stage = 'closed';
      if (!this.gentle(u)) await this.me(u, 'close', say.close(), { first: true });
    }
  }

  // ---- the teen typed something ----
  async text(u, raw) {
    const text = String(raw ?? '').trim().slice(0, 1000);
    if (!text) return;
    if (/^\/?forget me$/i.test(text)) return this.forget(u);
    // Danger is checked before anything else, even during setup or while paused.
    if (soundsDangerous(text)) return this.danger(u);

    const cmd = text.toLowerCase().replace(/^\//, '').replace(/[.!]+$/, '');
    if (u.setup) {
      if (!u.hold) return this.setupStep(u, text);
      if (cmd !== 'start') return this.me(u, 'safety', say.safetyAgain());
      this.comeBack(u); return this.setupStep(u, '');
    }
    if (cmd === 'start') {
      const was = u.paused || u.hold; this.comeBack(u);
      return this.me(u, 'reply', was ? say.started(u) : say.help());
    }
    if (u.hold) return this.me(u, 'safety', say.safetyAgain());
    if (cmd === 'help') return this.me(u, 'reply', say.help());
    if (cmd === 'pause' || cmd === 'stop') { u.paused = true; return this.me(u, 'reply', say.paused()); }

    const { d } = this.today(u), tiny = u.ladder.steps[TINY];
    let kind = quickRead(cmd), claim = ruleClaim(text);
    if (this.ai) { // the AI gets a say on danger for every message, not just the ones the rules can't read
      const r = await this.ai.read({ text, step: this.step(u, d) });
      if (r?.danger) return this.danger(u);
      kind = kind ?? r?.kind; claim = claim ?? r?.claim ?? null;
    }
    if (cmd === 'why') { const w = showWork(u.lastCheck); return this.me(u, 'reply', w ? say.work(w) : say.noWork()); }
    if (claim) { u.wantNote = 0; return this.check(u, claim, text); }
    if (u.wantNote > this.now() && !quickRead(cmd)) return this.keepNote(u, text);
    if (kind === 'wins') return this.showWins(u);
    if (kind === 'rest') return this.rest(u);
    if (kind === 'bad_day' || kind === 'excuse' || kind === 'done') {
      if (d.status === 'won') return kind === 'bad_day' ? this.recall(u, text) : this.me(u, 'reply', say.already());
      if (kind === 'done') return this.me(u, 'reply', say.proveIt(this.step(u, d)));
      d.rung = TINY;
      if (kind === 'excuse') return this.me(u, 'reply', say.excuse(u, { tiny }));
      d.hard = text.slice(0, 90);
      await this.me(u, 'badday', say.badDay(u, { tiny }));
      return this.recall(u, text);
    }
    u.talked = (u.talked ?? 0) + 1;
    return this.me(u, 'reply', say.talk(text, { step: this.step(u, d), tiny, won: d.status === 'won', seed: `${text}${u.talked}`, nudge: u.talked % 3 === 2 }));
  }

  // "I can never stay consistent." Is that true? Count, show the photos, then hand back the tiny task.
  async check(u, claim, text) {
    const { t, d } = this.today(u), c = factCheck(u, claim, t.date);
    if (claim === 'alone') c.line = u.lines.at(-1)?.text;
    u.lastCheck = c;
    const album = c.exhibits.map((w) => ({ photo: w.photo, text: say.exhibit(w), date: w.date, hard: w.hard }));
    await this.me(u, 'check', say.factCheck(c, text.slice(0, 90)), { check: { ...c, quote: text.slice(0, 90) }, album });
    const note = u.notes.at(-1);
    if (note) await this.me(u, 'witness', say.witness(note));
    if (d.status !== 'open') return;
    d.rung = TINY; d.hard = d.hard ?? text.slice(0, 90); d.checked = true;
    return this.me(u, 'badday', say.afterCheck(u.ladder.steps[TINY]));
  }
  async keepNote(u, text) {
    if (!friendLineIsOk(text)) return this.me(u, 'reply', say.noteMean());
    u.notes.push({ date: this.today(u).t.date, text: text.slice(0, 200) }); u.wantNote = 0;
    return this.me(u, 'reply', say.noteKept());
  }

  async danger(u) {
    const again = !!u.hold;
    u.hold = { since: this.now(), checked: false };
    u.later = []; // nothing queued for the friend goes out either
    const { d } = this.today(u);
    if (d.status === 'open') d.status = 'off';
    return this.me(u, 'safety', again ? say.safetyAgain() : say.safety());
  }

  async rest(u) {
    const { t, d } = this.today(u);
    if (d.status === 'won') return this.me(u, 'reply', say.already());
    const used = u.rests.find((x) => weekOf(x) === weekOf(t.date));
    if (used === t.date) return this.me(u, 'reply', say.rest());
    if (used) { d.rung = TINY; return this.me(u, 'reply', say.restUsed(used)); }
    u.rests.push(t.date); d.status = 'rest';
    return this.me(u, 'reply', say.rest());
  }

  // On a bad day, show proof from another bad day.
  async recall(u, text) {
    const w = bestMemory(u.wins, text);
    if (w) await this.me(u, 'memory', w.hard ? say.memory(w) : say.memoryPlain(w), { photo: w.photo });
  }
  async showWins(u) {
    if (!u.wins.length) return this.me(u, 'reply', say.noWins());
    return this.me(u, 'wins', `${u.wins.length} ${u.wins.length === 1 ? 'time' : 'times'} you showed up.`, { album: u.wins.slice(-10).map((w) => ({ photo: w.photo, text: w.hard ? say.memory(w) : say.memoryPlain(w) })) });
  }

  // ---- the teen sent a photo: { gray, image, ref } ----
  async photo(u, p) {
    if (u.setup) return this.setupStep(u, '');
    if (u.hold) return this.me(u, 'safety', say.safetyPhoto());
    const { t, d } = this.today(u);
    if (d.status === 'won') return this.me(u, 'reply', say.already());
    const step = this.step(u, d), proof = u.ladder.proof[d.rung];

    // 1. Checks that need no AI.
    if (isBlank(p.gray)) return this.me(u, 'reply', say.blank());
    const hash = fingerprint(p.gray);
    const twin = u.wins.find((w) => distance(w.hash, hash) <= SAME_PHOTO);
    if (twin) { d.hand = true; return this.me(u, 'reused', say.reused(twin)); }
    const secs = d.askedAt ? Math.round((this.now() - d.askedAt) / 1000) : null;
    if (secs !== null && secs < WAIT.fastSeconds && d.rung === FULL && !d.hand) { d.hand = true; return this.me(u, 'fast', say.fast(secs)); }

    // 2. The AI looks.
    const r = this.ai ? await this.ai.checkPhoto({ image: p.image, step, proof, hand: d.hand, look: lookFor(u.ladder, d.rung) }) : null;
    if (r?.private) { await this.dropPhotos(u, p); return this.me(u, 'reply', say.privatePhoto()); }
    if (r?.answer === 'no') { d.tries++; return this.me(u, 'reply', say.notIt(r.sees, d.hand ? `${step}, with your hand in the shot` : step), { look: { sees: r.sees, answer: 'no' } }); }
    if (r?.answer === 'unclear' && d.tries < 1) { d.tries++; return this.me(u, 'reply', say.retake()); }

    // 3. Clear yes, or a second "can't tell" (or no AI): take their word. Wrongly calling
    //    someone a liar on their worst day does more harm than letting one bad photo through.
    const trust = r?.answer !== 'yes';
    const late = d.stage === 'told' || d.stage === 'evening';
    d.status = 'won'; d.stage = 'closed';
    u.wins.push({ date: t.date, at: this.now(), step, rung: d.rung, hard: d.hard, hash, trust, sees: trust ? '' : r.sees, photo: await this.keepPhoto(p, u) });
    await this.me(u, 'win', say.win(u, { sees: trust ? '' : r.sees, rung: d.rung, hard: d.hard, trust, late, wk: week(u, t.date) }), { atom: week(u, t.date), look: { sees: trust ? '' : r.sees, answer: trust ? 'trust' : 'yes' } });
    // A good, full-size day is the time to write to the person who'll have the bad one.
    const last = u.notes.at(-1)?.date;
    if (!d.hard && !this.gentle(u) && u.wins.length >= 2 && (!last || last < addDays(t.date, -7)) && u.noteAsked !== weekOf(t.date)) {
      u.noteAsked = weekOf(t.date); u.wantNote = this.now() + 30 * MIN;
      await this.me(u, 'asknote', say.askNote());
    }
    if (d.told) {
      const m = { to: 'friend', kind: 'comeback', text: say.friendBack(u) };
      if (!(await this.emit(u, { ...m, first: true }))) u.later.push(m);
    }
  }

  // ---- the friend typed something ----
  async friendText(u, raw) {
    const text = String(raw ?? '').trim(), low = text.toLowerCase().replace(/[.!]+$/, '');
    if (!u.friend) return;
    if (low === 'stop' || low === 'no') { u.friend.ok = false; u.later = []; return this.sendRaw({ to: 'friend', kind: 'reply', text: say.friendNo(), user: u }); }
    if (!u.friend.ok) {
      if (!/^(yes|y|yeah|yep|sure|ok|okay|i'm in|im in)$/.test(low)) return this.emit(u, { to: 'friend', kind: 'invite', text: say.friendInvite(u) });
      u.friend.ok = true;
      await this.emit(u, { to: 'friend', kind: 'reply', text: say.friendYes(u) });
      const m = { to: 'me', kind: 'joined', text: say.friendJoined(u) };
      if (!(await this.emit(u, { ...m, first: true }))) u.later.push(m);
      return;
    }
    const { t } = this.today(u);
    u.friend.sent = u.friend.sent?.date === t.date ? u.friend.sent : { date: t.date, n: 0 };
    if (u.friend.sent.n >= 5) return this.emit(u, { to: 'friend', kind: 'reply', text: say.friendLimit() });
    if (!friendLineIsOk(text)) return this.emit(u, { to: 'friend', kind: 'reply', text: say.friendBlocked() });
    u.friend.sent.n++;
    const before = week(u, t.date).friend;
    if (!u.cheers.includes(t.date)) u.cheers.push(t.date);
    u.lines = [...u.lines.slice(-9), { date: t.date, text }];
    const m = { to: 'me', kind: 'cheer', text: say.fromFriend(u, text, week(u, t.date).friend > before) };
    if (!(await this.emit(u, { ...m, first: true }))) u.later.push(m);
    return this.emit(u, { to: 'friend', kind: 'reply', text: say.friendSent(u) });
  }

  // ---- setup: six quick questions ----
  async begin(u) { u.setup = 'age'; return this.me(u, 'setup', say.hello(), { buttons: ['Yes', 'No'] }); }
  async setupStep(u, text) {
    const low = text.toLowerCase();
    const ask = (next, msg, buttons) => { u.setup = next; return this.me(u, 'setup', msg, { buttons }); };
    switch (u.setup) {
      case 'age':
        if (/^y/.test(low)) return ask('name', say.askName());
        if (/^n/.test(low)) { await this.me(u, 'setup', say.tooYoung()); return this.forget(u, true); }
        return ask('age', say.hello(), ['Yes', 'No']);
      case 'name': {
        const n = text.replace(/[^\p{L} '-]/gu, '').trim().split(' ')[0].slice(0, 20);
        if (!n) return ask('name', say.askName());
        u.name = n;
        return ask('task', say.askTask(), Object.values(PRESETS).map((p) => p.label));
      }
      case 'task': {
        if (text.length < 3) return ask('task', say.askTask(), Object.values(PRESETS).map((p) => p.label));
        const key = Object.keys(PRESETS).find((k) => PRESETS[k].label.toLowerCase() === low);
        if (key) u.ladder = preset(key);
        else {
          if (!taskIsOk(text)) return ask('task', say.badTask(), Object.values(PRESETS).map((p) => p.label));
          const base = basicLadder(text), r = this.ai ? await this.ai.ladder(text) : null;
          if (r?.ok === false) return ask('task', say.badTask(), Object.values(PRESETS).map((p) => p.label));
          u.ladder = r?.ok ? { ...base, steps: r.steps, proof: r.proof } : base;
        }
        return ask('time', say.askTime(u.ladder), ['6:30', '6:50', '7:15']);
      }
      case 'time': {
        const m = low.match(/^(\d{1,2})(?::(\d{2}))?\s*(am)?$/), v = m && +m[1] * 60 + +(m[2] || 0);
        if (!m || +(m[2] || 0) > 59 || v < toMin(u.quiet.to) || v > 11 * 60) return ask('time', say.badTime(), ['6:30', '6:50', '7:15']);
        u.askMin = v; u.weekendMin = Math.max(v, 9 * 60);
        return ask('consequence', say.askConsequence(), SAFE_CONSEQUENCES);
      }
      case 'consequence': {
        const c = checkConsequence(text);
        if (!c.ok) return ask('consequence', c.why === 'too short' ? say.askConsequence() : say.badConsequence(c.why), SAFE_CONSEQUENCES);
        u.consequence = c.text;
        return ask('friend', say.askFriend(), ['Skip']);
      }
      default: {
        u.setup = null;
        const n = text.replace(/[^\p{L} '-]/gu, '').trim().split(' ')[0].slice(0, 20);
        if (n && !/^skip$/i.test(n)) { u.friend = { name: n, id: null, ok: false }; await this.me(u, 'setup', say.friendLink(n, this.inviteLink(u))); }
        // If today's ask time has already passed, start tomorrow. Nobody gets called out on day one.
        const { t, d } = this.today(u), wkend = (x) => x === 0 || x === 6;
        const todayAsk = wkend(t.dow) ? u.weekendMin : u.askMin, now = t.min < todayAsk;
        if (!now) d.status = 'off';
        return this.me(u, 'setup', say.ready(u, now ? `today, ${clock(todayAsk)}` : `tomorrow, ${clock(wkend((t.dow + 1) % 7) ? u.weekendMin : u.askMin)}`));
      }
    }
  }

  async forget(u, quiet) {
    await this.dropPhotos(u);
    if (!quiet) await this.me(u, 'reply', say.forgot());
    const fresh = newUser({ id: u.id, tz: u.tz });
    for (const k of Object.keys(u)) delete u[k];
    Object.assign(u, fresh, { deleted: true });
  }
}

// Obvious messages don't need an AI.
export function quickRead(s) {
  if (/^(wins?|my wins|gallery|show me my wins)$/.test(s)) return 'wins';
  if (/^(rest|rest day|day off)$/.test(s)) return 'rest';
  if (/^(done|did it|finished|i did it|all done|yes|yep)$/.test(s)) return 'done';
  if (/\b(bad day|worst day|rough day|awful day|feel(ing)? (down|sad|bad|awful|terrible|low|sick)|so tired|exhausted|depress\w*|overwhelm\w*|can'?t (do (it|this)|today|get up)|everything sucks|today sucks)\b/.test(s.replace(/’/g, "'"))) return 'bad_day';
  if (/\b(later|in a (min|minute|sec|bit)|not now|too busy|no time|tomorrow|5 more min\w*|don'?t feel like|do i have to|forgot)\b/.test(s)) return 'excuse';
  return null;
}

// Pick the past win whose bad-day words are closest to today's. Newer wins break ties.
export function bestMemory(wins, text) {
  const words = (s) => new Set(String(s || '').toLowerCase().match(/[a-z']{3,}/g) || []);
  const now = words(text);
  let best = null, top = -1;
  wins.forEach((w, i) => {
    let score = w.hard ? 10 : 0;
    for (const x of words(w.hard)) if (now.has(x)) score += 3;
    score += i / (wins.length + 1);
    if (score > top) { top = score; best = w; }
  });
  return best;
}
