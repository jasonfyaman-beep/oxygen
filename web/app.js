// The web demo. It runs the same engine as the Telegram bot, with a clock you control.
import { Oxygen, newUser } from './core/engine.js';
import { local, clock, addDays, niceDate } from './core/time.js';
import { shrink } from './core/photo.js';
import { atomSvg, logoSvg, week } from './core/atom.js';
import { makeAI } from './core/ai.js';
import { say } from './core/copy.js';
import { view, entry, remember } from './core/view.js';
import { PICTURES, pastPhoto } from './pictures.js';
import { mountPhone } from './phone.js';
import { silk } from './silk.js';

const $ = (id) => document.getElementById(id), MIN = 60000, TZ = 'America/New_York';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };

let now, u, ox, run = 0, busy = false, realAI = null, playing = false;
const shots = {}; // ready-made photos, read into pixels once
let samLog = [], phone = null, chat = null, typing = false; // what Sam's phone shows

async function toPhoto(src, extra = {}) {
  const img = new Image(); img.src = src; await img.decode();
  const s = Math.min(1, 1000 / Math.max(img.naturalWidth, img.naturalHeight));
  const c = Object.assign(document.createElement('canvas'), { width: Math.round(img.naturalWidth * s), height: Math.round(img.naturalHeight * s) });
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, c.width, c.height);
  const url = c.toDataURL('image/jpeg', 0.82);
  return { gray: shrink(g.getImageData(0, 0, c.width, c.height).data, c.width, c.height), ref: url, image: { type: 'image/jpeg', base64: url.split(',')[1] }, ...extra };
}

// With the real AI on, every photo goes to it. With it off, the sample photos have preset answers.
const demoAI = {
  async checkPhoto(q) {
    const p = PICTURES[q.image.sample];
    if (realAI && !playing) return think(realAI.checkPhoto(q));
    if (!p) return null;
    const want = { 'make your bed': 'made', 'pull the blanket flat': 'made', 'put both feet on the floor': 'feet' }[q.step];
    return { answer: want === q.image.sample ? 'yes' : 'no', sure: 1, sees: p.sees, private: false };
  },
  read: (q) => (realAI && !playing ? think(realAI.read(q)) : null),
  callout: (q) => (realAI && !playing ? think(realAI.callout(q)) : null),
  ladder: async () => null,
};
async function think(p) { note('The AI is reading that...'); const r = await p; note(r ? 'Real AI read that, on this device.' : 'The AI didn\'t answer, so the app used its own rules.'); return r; }
const note = (t) => { $('note').textContent = t; };

function bubble(log, cls, text) {
  const box = $(log), t = clock(local(now, TZ).min);
  box.querySelector('.empty')?.remove();
  if (box.dataset.t !== t) { box.append(el('time', '', t)); box.dataset.t = t; }
  const b = el('div', `b ${cls}`, text);
  box.append(b); box.scrollTo({ top: b.offsetHeight > box.clientHeight - 40 ? b.offsetTop - box.offsetTop - 30 : box.scrollHeight, behavior: calm ? 'auto' : 'smooth' });
}

const VERDICT = { false: 'Not true.', half: 'Half true.', true: 'Mostly true, for now.', unknown: 'Too early to say.', uncheckable: 'Can\'t be checked.' };
let shown = null, badMonth = false;
function drawRecord() {
  const today = local(now, TZ).date, c = shown, box = $('record');
  const cells = Array.from({ length: 28 }, (_, i) => { const date = addDays(today, i - 27), d = u.days[date], w = u.wins.find((x) => x.date === date); return `<i class="${d?.status === 'won' ? (w?.trust ? 'trust' : 'did') : d?.status === 'missed' ? '' : 'off'}" title="${niceDate(date)}"></i>`; }).join('');
  box.replaceChildren();
  if (c) {
    const t = el('div', 'tally');
    if (c.of !== null) t.append(el('b', '', `${c.n} of ${c.of}`), el('span', '', `${c.unit}${c.checked ? `, ${c.checked} with a checked photo` : ''}`));
    t.append(el('div', `verdict${c.verdict === 'false' ? '' : ' plain'}`, VERDICT[c.verdict])); box.append(el('q', '', c.quote), t);
  }
  else { const h = el('h2', '', 'Sam\'s last 4 weeks'); box.append(h); }
  const g = el('div', 'days'); g.innerHTML = cells; g.setAttribute('role', 'img'); g.setAttribute('aria-label', 'The last 28 days'); box.append(g);
  if (c?.exhibits.length) { const p = el('div', 'proof'); for (const w of c.exhibits) { const im = el('img'); im.src = w.photo; im.alt = `${niceDate(w.date)}: ${w.sees}`; p.append(im); } box.append(p); }
  if (!c) box.append(el('p', 'key', 'Yellow: did it, photo checked. Half: did it, on Sam\'s word. Ring: missed. Faint: not asked.'));
}
function draw() {
  const t = local(now, TZ), w = week(u, t.date);
  $('time').textContent = clock(t.min); $('day').textContent = new Date(t.date + 'T12:00Z').toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' });
  $('atom').innerHTML = atomSvg(w); drawRecord(); drawRows(); seen();
  $('count').textContent = `This week Sam filled ${w.mine} of 6. Riley filled ${w.friend} of 2.`;
  $('gallery').replaceChildren(...u.wins.slice(-8).reverse().map((x) => {
    const f = el('figure'), i = el('img'), c = el('figcaption'); i.src = x.photo; i.alt = x.sees || x.step;
    c.append(el('b', '', niceDate(x.date)), x.hard ? `Sam said "${x.hard}" and did it anyway.` : x.trust ? 'Counted, on Sam\'s word.' : 'Photo checked.'); f.append(i, c); return f;
  }));
}

// Every asked day, newest first. Photos open one at a time.
let filter = 'all'; const open = new Set();
function drawRows() {
  const list = Object.values(u.days).filter((d) => ['won', 'missed'].includes(d.status) && (filter === 'all' || d.status === filter)).sort((a, b) => (a.date < b.date ? 1 : -1));
  $('rows').replaceChildren(...list.map((d) => {
    const w = u.wins.find((x) => x.date === d.date), tr = el('tr'), td = (...k) => { const c = el('td'); c.append(...k); tr.append(c); return c; };
    const when = el('div', 'when'), name = el('div'); when.append(el('i', w ? 'y' : '', String(+d.date.slice(8))), name); name.append(el('b', '', niceDate(d.date)), d.hard ? el('small', '', `"${d.hard}"`) : ''); td(when);
    td(el('b', '', w ? w.step[0].toUpperCase() + w.step.slice(1) : 'Make your bed'), el('small', '', w?.rung === 2 ? 'Tiny version' : w?.rung === 1 ? 'Smaller version' : 'Full task'));
    td(el('span', `pill${w ? '' : ' no'}`, w ? 'Done' : 'Missed'));
    if (!w) td(el('small', '', 'No photo'));
    else if (open.has(d.date)) { const i = el('img'); i.src = w.photo; i.alt = w.sees || w.step; td(i); }
    else { const b = el('button', '', 'Show photo'); b.type = 'button'; b.onclick = () => { open.add(d.date); drawRows(); }; td(b); }
    td(w ? el('span', `pill${w.trust ? ' half' : ''}`, w.trust ? "Not sure, took Sam's word" : `Passed: ${w.sees || 'task done'}`) : el('small', '', 'Nothing to check'));
    return tr;
  }));
}

// Sam's made-up past, oldest first. w: did it. h: did it on a bad day. t: on trust. x: missed. r: rest day.
const GOOD = 'wwrwxwhwwtxwwr' + 'whw', BAD = 'xxrxxwxxxxxxxr' + 'xxx';
const HARD = ['fight with my brother, don\'t want to', 'failed my chem test, today sucks'];
function reset() {
  document.body.classList.remove('talking'); run++; playing = false; shown = null; open.clear(); $('play').textContent = 'Play the worst day';
  now = Date.parse('2026-12-17T11:49:00Z'); // a Thursday, 6:49 AM
  u = newUser({ name: 'Sam', friend: 'Riley', tz: TZ });
  const today = local(now, TZ).date, past = badMonth ? BAD : GOOD; let h = 0;
  [...past].forEach((c, i) => {
    const date = addDays(today, i - past.length), did = 'wht'.includes(c), hard = c === 'h' ? HARD[h++] : null, pic = c === 'h' ? 'feet' : 'made';
    u.days[date] = { date, status: did ? 'won' : c === 'r' ? 'rest' : 'missed', stage: 'closed', hard };
    // No fingerprint on these, so the sample photos can be used today without tripping the same-photo check.
    if (did) u.wins.push({ date, at: now, step: u.ladder.steps[hard ? 2 : 0], rung: hard ? 2 : 0, hard, hash: '', trust: c === 't', sees: PICTURES[pic].sees, photo: pastPhoto(date, hard) });
  });
  if (!badMonth) u.notes.push({ date: addDays(today, -5), text: 'bro just stand up. you always feel better after' });
  u.noteAsked = addDays(today, -3);
  u.cheers.push(addDays(today, -2)); u.lines.push({ date: addDays(today, -2), text: 'lets gooo' });
  ox = new Oxygen({ ai: demoAI, now: () => now, keepPhoto: async (p) => p.ref, send: async (m) => {
    if (playing && ['witness', 'badday'].includes(m.kind)) await new Promise((r) => setTimeout(r, 1700));
    if (!playing && m.to === 'me' && !skipping) { // it types first, like anyone would
      typing = true; await seen(); await new Promise((r) => setTimeout(r, calm ? 200 : m.kind === 'witness' ? 3600 : Math.min(1500, 650 + m.text.length * 4))); typing = false;
    }
    if (m.check) { shown = m.check; draw(); if (playing && innerWidth < 681) $('record').scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); }
    if (m.to !== 'me') return bubble('riley', m.kind, m.text);
    remember(samLog, entry(u, m, now)); await seen();
  } });
  samLog = []; typing = false; phone.reset(); chat.reset(); $('talk').hidden = true;
  $('riley').replaceChildren(el('p', 'empty', 'Riley said yes to being backup. It\'s quiet until Sam skips.')); $('riley').dataset.t = '';
  note('Sam and Riley are made up, and these are stock photos. The app logic is real.'); draw();
}

// The box at the top and Sam's phone show the same chat.
const seen = async () => { await phone.refresh(); if (!$('talk').hidden) await chat.refresh(); };
let skipping = false;
// Move the clock minute by minute until something happens.
async function ahead() {
  const count = () => (samLog.at(-1)?.id ?? 0) + $('riley').children.length, from = count(), start = now;
  skipping = true; try { do { now += MIN; await ox.tick(u); } while (count() === from && now - start < 26 * 60 * MIN); } finally { skipping = false; }
  draw();
}
async function act(job) { // one thing at a time
  if (busy) return; busy = true;
  try { await job(); } catch (e) { note('That didn\'t work. Try again.'); console.error(e); } finally { busy = false; draw(); }
}
const samSays = async (t) => { remember(samLog, { who: 'me', kind: 'text', text: t, at: now }); await seen(); await ox.text(u, t); };
const rileySays = async (t) => { bubble('riley', 'mine', t); await ox.friendText(u, t); };
const samSends = async (p) => { remember(samLog, { who: 'me', kind: 'photo', at: now, local: p.ref }); await seen(); await ox.photo(u, p); };
const pic = (k) => ({ ...shots[k], image: { ...shots[k].image, sample: k } });

const STORY = [
  [500, 'It asks first. One task, one photo.', ahead],
  [2400, 'Sam skips. 30 minutes later: a blunt call-out and a smaller task.', ahead],
  [3600, 'Still nothing. Riley finds out. Not why. Just that Sam skipped.', ahead],
  [3400, 'Riley sends one line.', async () => { now += 2 * MIN; await rileySays('get up. we have chem and i need you there'); }],
  [3000, 'Then Sam says the thing everyone says. Oxygen checks it.', async () => { now += MIN; await samSays('i can never stay consistent'); }],
  [8200, 'Wrong photo. It can tell.', async () => { now += MIN; await samSends(pic('messy')); }],
  [3000, 'Feet on the floor. That\'s the whole win.', async () => { now += MIN; await samSends(pic('feet')); }],
  [3600, 'Now try it yourself. Or give Sam a bad month and ask again.', async () => {}],
];
async function play() {
  if (busy) return;
  if (playing) { reset(); return; }
  reset(); playing = true; const mine = run; $('play').textContent = 'Stop';
  for (const [wait, text, job] of STORY) {
    await new Promise((r) => setTimeout(r, wait)); if (run !== mine) return;
    await act(async () => { note(text); await job(); });
  }
  playing = false; $('play').textContent = 'Play it again';
}
const stopStory = () => { if (playing) { run++; playing = false; $('play').textContent = 'Play the worst day'; } };

function chips(id, list) { $(id).replaceChildren(...list.map(([t, f]) => { const b = el('button', '', t); b.type = 'button'; b.onclick = () => { stopStory(); act(f); }; return b; })); }
// Sam's phone is the real app screen (phone.js), the same one the Telegram bot opens. Here it talks to the engine on this page.
const SAM = [
  ...['i can never stay consistent', 'this week was a waste', 'i missed a day so what\'s the point', 'i\'m so lazy', 'why', 'i can\'t today'].map((t) => [t, () => samSays(t)]),
  ...Object.entries(PICTURES).slice(0, 3).map(([k, p]) => [`Photo: ${p.label.toLowerCase()}`, () => samSends(pic(k))]),
  ['Rest', () => samSays('rest')], ['Wins', () => samSays('wins')],
].map(([t, f]) => [t, () => { stopStory(); act(f); }]);
async function samOwn(f) {
  const url = URL.createObjectURL(f);
  await act(async () => {
    let p; try { p = await toPhoto(url); } catch { note('Your browser can\'t open that kind of photo. Try a JPG or a screenshot.'); return; } finally { URL.revokeObjectURL(url); }
    if (!realAI) note('Real AI is off, so your photo is taken on trust. Turn it on at the top.');
    await samSends(p);
  });
}
const same = { state: () => ({ ...view(u, now, samLog, (w) => w.photo), typing }), src: (p) => p, say: (t) => { stopStory(); return act(() => samSays(t)); }, photo: (f) => { stopStory(); return samOwn(f); } };
phone = mountPhone($('sam'), { ...same, chips: () => SAM });
chat = mountPhone($('talk'), { ...same, chips: () => [] });
chips('rileyChips', ["get up, let's go", 'proud of you', 'you\'re pathetic', 'STOP'].map((t) => [t, () => rileySays(t)]));
for (const [f, i, go] of [['rileyForm', 'rileyText', rileySays]]) {
  $(f).onsubmit = (e) => { e.preventDefault(); const t = $(i).value.trim(); if (!t || busy) return; $(i).value = ''; stopStory(); act(() => go(t)); };
}
// The big box at the top is Sam's keyboard too, and the answer lands right above it.
const toAnswer = () => $('sheet').scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' });
function talk(t) { if (busy) return; stopStory(); if ($('talk').hidden) { $('talk').hidden = false; chat.reset(); } document.body.classList.add('talking'); act(() => samSays(t)); }
$('askForm').onsubmit = (e) => { e.preventDefault(); const t = $('askText').value.trim(); if (!t || busy) return; $('askText').value = ''; talk(t); };
$('try').replaceChildren(...['i can never stay consistent', 'today sucks', 'i\'m so tired', 'this week was a waste'].map((t) => { const b = el('button', '', t); b.type = 'button'; b.onclick = () => talk(t); return b; }));
for (const b of $('filters').children) b.onclick = () => { filter = b.dataset.f; for (const o of $('filters').children) o.setAttribute('aria-pressed', String(o === b)); drawRows(); };
$('play').onclick = () => { toAnswer(); play(); };
$('skip').onclick = () => { stopStory(); act(ahead); };
$('reset').onclick = () => { if (!busy) reset(); };
$('photo').onclick = () => $('ownPhoto').click();
$('ownPhoto').onchange = () => { const f = $('ownPhoto').files[0]; $('ownPhoto').value = ''; if (f && !busy) { stopStory(); if ($('talk').hidden) { $('talk').hidden = false; chat.reset(); } samOwn(f); } };
$('more').onclick = toAnswer;
$('month').onclick = () => { if (busy) return; badMonth = !badMonth; $('month').setAttribute('aria-pressed', String(badMonth)); $('month').textContent = badMonth ? 'Give Sam a good month' : 'Give Sam a bad month'; reset(); note('New record. Now tell Oxygen "i can never stay consistent".'); };

// ---- real AI: two small open models that run right here. As a Claude artifact, downloads are blocked, so it asks Claude instead. ----
async function findAI() {
  try { const { loadAI } = await import('./models.js'); return await loadAI((p) => { $('ai').textContent = `Loading ${p}%`; }, console.warn); } catch (e) { console.warn('On-device AI not available here:', e.message); }
  const sample = await Promise.race([window.claude?.use?.('sample') ?? null, new Promise((r) => setTimeout(r, 15000, null))]);
  if (!sample) return null;
  return makeAI(({ prompt, image }) => sample.json(prompt, image ? { images: [new Blob([Uint8Array.from(atob(image.base64), (c) => c.charCodeAt(0))], { type: image.type })], cache: false } : { cache: false }), { timeoutMs: 60000 });
}
const OFF = 'Turn on real AI (free, 47 MB)';
$('ai').textContent = OFF;
$('ai').onclick = async () => {
  if (realAI) { realAI = null; $('ai').setAttribute('aria-pressed', 'false'); $('ai').textContent = OFF; note('Real AI is off. The app uses its own rules.'); return; }
  $('ai').disabled = true; $('ai').textContent = 'Loading...';
  realAI = await findAI(); $('ai').disabled = false;
  $('ai').setAttribute('aria-pressed', String(!!realAI)); $('ai').textContent = realAI ? 'Real AI is on' : OFF;
  note(realAI ? (realAI.local ? 'Real AI is on, and it runs on this device. Send your own photo, or type a bad thought in your own words.' : 'Real AI is on, through Claude. Send your own photo, or type a bad thought.') : 'The AI couldn\'t load here. The demo still works with its own rules.');
};

$('mark').innerHTML = logoSvg(); silk($('silk'));
for (const [k, p] of Object.entries(PICTURES)) shots[k] = await toPhoto(p.src);
reset();
window.oxygen = { get user() { return u; } };
