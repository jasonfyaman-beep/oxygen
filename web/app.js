// The web demo. It runs the same engine as the Telegram bot, with a clock you control.
import { Oxygen, newUser } from './core/engine.js';
import { local, clock, addDays, niceDate } from './core/time.js';
import { shrink } from './core/photo.js';
import { atomSvg, logoSvg, week } from './core/atom.js';
import { makeAI } from './core/ai.js';
import { say } from './core/copy.js';
import { PICTURES } from './pictures.js';

const $ = (id) => document.getElementById(id), MIN = 60000, TZ = 'America/New_York';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };

let now, u, ox, run = 0, busy = false, realAI = null, playing = false;
const shots = {}; // ready-made pictures, turned into real pixels

async function toPhoto(src, extra = {}) {
  const img = new Image(); img.src = src; await img.decode();
  const s = Math.min(1, 1000 / Math.max(img.naturalWidth, img.naturalHeight));
  const c = Object.assign(document.createElement('canvas'), { width: Math.round(img.naturalWidth * s), height: Math.round(img.naturalHeight * s) });
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, c.width, c.height);
  const url = c.toDataURL('image/jpeg', 0.82);
  return { gray: shrink(g.getImageData(0, 0, c.width, c.height).data, c.width, c.height), ref: url, image: { type: 'image/jpeg', base64: url.split(',')[1] }, ...extra };
}

// Drawn pictures come with a known answer. Photos you take go to the real AI if it's on.
const demoAI = {
  async checkPhoto(q) {
    const p = PICTURES[q.image.sample];
    if (!p) return realAI ? think(realAI.checkPhoto(q)) : null;
    const want = { 'make your bed': 'made', 'pull the blanket flat': 'made', 'put both feet on the floor': 'feet' }[q.step];
    return { answer: want === q.image.sample ? 'yes' : 'no', sure: 1, sees: p.sees, private: false };
  },
  read: (q) => (realAI && !playing ? think(realAI.read(q)) : null),
  callout: (q) => (realAI && !playing ? think(realAI.callout(q)) : null),
  ladder: async () => null,
};
async function think(p) { note('The AI is looking...'); const r = await p; note(r ? 'That answer came from real AI.' : 'The AI didn\'t answer, so the app used its own rules.'); return r; }
const note = (t) => { $('note').textContent = t; };

function bubble(log, cls, text, photo) {
  const box = $(log), t = clock(local(now, TZ).min);
  box.querySelector('.empty')?.remove();
  if (box.dataset.t !== t) { box.append(el('time', '', t)); box.dataset.t = t; }
  const b = el('div', `b ${cls}${photo ? ' pic' : ''}`);
  if (photo) { const i = el('img'); i.src = photo; i.alt = cls.includes('mine') ? 'Photo Sam sent' : 'A past win'; b.append(i); if (text) b.append(el('span', '', text)); } else b.textContent = text;
  box.append(b); box.scrollTo({ top: b.offsetHeight > box.clientHeight - 40 ? b.offsetTop - box.offsetTop - 30 : box.scrollHeight, behavior: calm ? 'auto' : 'smooth' });
}

function draw() {
  const t = local(now, TZ), w = week(u, t.date);
  $('time').textContent = clock(t.min); $('day').textContent = new Date(t.date + 'T12:00Z').toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' });
  $('atom').innerHTML = atomSvg(w);
  $('count').textContent = `Sam filled ${w.mine} of 6. Riley filled ${w.friend} of 2.`;
  $('gallery').replaceChildren(...u.wins.slice().reverse().map((x) => {
    const f = el('figure'), i = el('img'), c = el('figcaption'); i.src = x.photo; i.alt = x.sees || x.step;
    c.append(el('b', '', niceDate(x.date)), x.hard ? `Sam said "${x.hard}" and did it anyway.` : x.trust ? 'Counted on trust.' : 'Did it.'); f.append(i, c); return f;
  }));
}

function reset() {
  run++; playing = false; $('play').textContent = 'Play the worst day'; $('play').disabled = false;
  now = Date.parse('2026-12-17T11:49:00Z'); // a Thursday, 6:49 AM
  u = newUser({ name: 'Sam', friend: 'Riley', tz: TZ });
  const mon = addDays(local(now, TZ).date, -3), old = [[0, 'made', 0, null], [1, 'feet', 2, 'failed my chem test, today sucks'], [2, 'made', 0, null]];
  for (const [n, pic, rung, hard] of old) {
    // No fingerprint on these, so the drawn pictures can be reused today without tripping the same-photo check.
    u.wins.push({ date: addDays(mon, n), at: now, step: u.ladder.steps[rung], rung, hard, hash: '', trust: false, sees: PICTURES[pic].sees, photo: shots[pic].ref });
    u.days[addDays(mon, n)] = { date: addDays(mon, n), status: 'won', stage: 'closed' };
  }
  u.cheers.push(addDays(mon, 1));
  ox = new Oxygen({ ai: demoAI, now: () => now, keepPhoto: async (p) => p.ref, send: async (m) => {
    const log = m.to === 'me' ? 'sam' : 'riley';
    bubble(log, m.kind, m.text, m.photo);
    for (const a of m.album ?? []) bubble(log, 'memory', a.text, a.photo);
  } });
  for (const [id, text] of [['sam', 'It\'s 6:49 AM. Sam\'s phone is about to buzz.'], ['riley', 'Riley said yes to being backup. It\'s quiet until Sam skips.']]) { $(id).replaceChildren(el('p', 'empty', text)); $(id).dataset.t = ''; }
  note('Sam and Riley are made up. The app logic is real.'); draw();
}

// Move the clock minute by minute until something happens.
async function ahead() {
  const count = () => $('sam').children.length + $('riley').children.length, from = count(), start = now;
  do { now += MIN; await ox.tick(u); } while (count() === from && now - start < 26 * 60 * MIN);
  draw();
}
async function act(job) { // one thing at a time
  if (busy) return; busy = true;
  try { await job(); } catch (e) { note('That didn\'t work. Try again.'); console.error(e); } finally { busy = false; draw(); }
}
const samSays = async (t) => { bubble('sam', 'mine', t); await ox.text(u, t); };
const rileySays = async (t) => { bubble('riley', 'mine', t); await ox.friendText(u, t); };
const samSends = async (p) => { bubble('sam', 'mine', '', p.ref); await ox.photo(u, p); };
const pic = (k) => ({ ...shots[k], image: { ...shots[k].image, sample: k } });

const STORY = [
  [600, 'It asks first. One task, one photo.', ahead],
  [2600, 'Sam ignores it. 30 minutes later: the call-out, and a smaller task.', ahead],
  [4200, 'Still nothing. Riley gets told, and the deal kicks in.', async () => { await ahead(); }],
  [4600, 'Riley sends one line. That fills a spot Sam can\'t fill alone.', async () => { now += 2 * MIN; await rileySays('get up. we have chem and i need you there'); }],
  [3600, 'Sam is honest about it. The task shrinks to the smallest thing.', async () => { now += MIN; await samSays('today sucks. i can\'t'); }],
  [5200, 'Wrong photo. It can tell.', async () => { now += MIN; await samSends(pic('messy')); }],
  [3400, 'Feet on the floor. That\'s the whole win.', async () => { now += MIN; await samSends(pic('feet')); }],
  [3800, 'That was the worst day, and it still counted. Now try it yourself.', async () => {}],
];
async function play() {
  if (busy) return;
  if (playing) { reset(); return; }
  reset(); playing = true; const mine = run; $('play').textContent = 'Stop';
  for (const [wait, text, job] of STORY) {
    await new Promise((r) => setTimeout(r, wait)); if (run !== mine) return;
    await act(async () => { await job(); note(text); });
  }
  playing = false; $('play').textContent = 'Play it again';
}
const stopStory = () => { if (playing) { run++; playing = false; $('play').textContent = 'Play the worst day'; } };

function chips(id, list) { $(id).replaceChildren(...list.map(([t, f]) => { const b = el('button', '', t); b.type = 'button'; b.onclick = () => { stopStory(); act(f); }; return b; })); }
chips('samChips', [
  ...Object.entries(PICTURES).slice(0, 3).map(([k, p]) => [`Photo: ${p.label.toLowerCase()}`, () => samSends(pic(k))]),
  ['Your own photo', async () => $('file').click()],
  ["I can't today", () => samSays("i can't today")], ['Later', () => samSays('later')], ['Wins', () => samSays('wins')], ['Rest', () => samSays('rest')],
]);
chips('rileyChips', ["get up, let's go", 'proud of you', 'you\'re pathetic', 'STOP'].map((t) => [t, () => rileySays(t)]));
for (const [f, i, go] of [['samForm', 'samText', samSays], ['rileyForm', 'rileyText', rileySays]]) {
  $(f).onsubmit = (e) => { e.preventDefault(); const t = $(i).value.trim(); if (!t || busy) return; $(i).value = ''; stopStory(); act(() => go(t)); };
}
$('file').onchange = async (e) => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  const url = URL.createObjectURL(f);
  await act(async () => {
    let p; try { p = await toPhoto(url); } catch { note('Your browser can\'t open that kind of photo. Try a JPG or a screenshot.'); return; } finally { URL.revokeObjectURL(url); }
    if (!realAI) note('Real AI is off, so your photo is taken on trust. Turn it on at the top.');
    await samSends(p);
  });
};
$('play').onclick = play;
$('skip').onclick = () => { stopStory(); act(ahead); };
$('reset').onclick = () => { if (!busy) reset(); };

// ---- real AI: our own server if this is the website, or the viewer's Claude if it's an artifact ----
async function findAI() {
  try {
    const r = await fetch('/api/ai'); const j = r.ok ? await r.json() : null;
    if (j?.on) {
      const go = async (job, args, image) => { const x = await fetch('/api/ai', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ job, args, image }) }); return x.ok ? (await x.json()).result : null; };
      const safe = (p) => p.catch(() => null);
      return { checkPhoto: ({ image, ...a }) => safe(go('photo', a, image)), read: (a) => safe(go('read', a)), callout: (a) => safe(go('callout', a)), ladder: (task) => safe(go('ladder', { task })) };
    }
  } catch { /* not the website */ }
  const sample = await Promise.race([window.claude?.use?.('sample') ?? null, new Promise((r) => setTimeout(r, 15000, null))]);
  if (!sample) return null;
  return makeAI(({ prompt, image }) => sample.json(prompt, image ? { images: [new Blob([Uint8Array.from(atob(image.base64), (c) => c.charCodeAt(0))], { type: image.type })], cache: false } : { cache: false }), { timeoutMs: 60000 });
}
$('ai').onclick = async () => {
  if (realAI) { realAI = null; $('ai').setAttribute('aria-pressed', 'false'); $('ai').textContent = 'Turn on real AI'; note('Real AI is off. The app uses its own rules.'); return; }
  $('ai').disabled = true; $('ai').textContent = 'Checking...';
  realAI = await findAI(); $('ai').disabled = false;
  $('ai').setAttribute('aria-pressed', String(!!realAI)); $('ai').textContent = realAI ? 'Real AI is on' : 'Turn on real AI';
  note(realAI ? 'Real AI is on. Send your own photo, or type anything as Sam.' : 'Real AI isn\'t set up here. The demo still works with its own rules.');
};

$('mark').innerHTML = logoSvg();
$('atomFull').innerHTML = atomSvg({ mine: 6, friend: 2 }, { label: 'A full oxygen atom: 6 of your spots and 2 friend spots' });
for (const [k, p] of Object.entries(PICTURES)) shots[k] = await toPhoto(`data:image/svg+xml,${encodeURIComponent(p.svg)}`);
reset();
window.oxygen = { get user() { return u; } };
