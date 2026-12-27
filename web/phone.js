// The Oxygen app: chat, days and wins on one small screen. The web demo and the Telegram app both draw this.
// api = { state() -> data from core/view.js, say(text), photo(file), src(pic) -> image address, chips? }
import { atomSvg, logoSvg } from './core/atom.js';
import { silk } from './silk.js';

const ICON = {
  up: '<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>', check: '<path d="M20 6 9 17l-5-5"/>',
  camera: '<path d="M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z"/><circle cx="12" cy="13" r="3"/>',
  chat: '<path d="M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z"/>',
  days: '<path d="M8 2v3M16 2v3"/><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M8 13h.01M12 13h.01M16 13h.01M8 17h.01M12 17h.01M16 17h.01"/>',
  wins: '<path d="m22 11-1.296-1.296a2.4 2.4 0 0 0-3.408 0L11 16"/><path d="M4 8a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2"/><circle cx="13" cy="7" r="1"/><rect x="8" y="2" width="14" height="14" rx="2"/>',
};
const svg = (n, s = 20, w = 2) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]}</svg>`;
const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter((k) => k != null)); return e; };
const icon = (cls, n, s, w) => { const e = el('span', cls); e.innerHTML = svg(n, s, w); return e; };
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : '');
const VERDICT = { false: 'Not true.', half: 'Half true.', true: 'Mostly true, for now.', unknown: 'Too early to say.', uncheckable: "Can't be checked." };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

export function mountPhone(root, api) {
  let s = null, tab = 'chat', filter = 'all', drawn = null, busy = false, first = true;
  root.classList.add('ox');
  root.innerHTML = `
    <header class="ox-top"><span class="ox-brand"><i></i>Oxygen</span><span class="ox-week"></span></header>
    <div class="ox-body">
      <section class="ox-chat" data-tab="chat"><div class="ox-scroll" role="log" tabindex="0" aria-label="Chat with Oxygen"><div class="ox-today"><canvas aria-hidden="true"></canvas><div></div></div><div class="ox-log"></div></div></section>
      <section class="ox-scroll" data-tab="days" tabindex="0" aria-label="Every day" hidden></section>
      <section class="ox-scroll" data-tab="wins" tabindex="0" aria-label="Your wins" hidden></section>
    </div>
    <div class="ox-foot">
      <div class="ox-chips"></div>
      <form class="ox-box"><input aria-label="Message Oxygen" placeholder="Reply to Oxygen…" autocomplete="off" maxlength="300"><div><button type="button" class="ox-cam" aria-label="Send a photo">${svg('camera', 21)}</button><span class="ox-who"></span><button type="submit" class="ox-go" aria-label="Send">${svg('up', 19, 2.6)}</button></div></form>
      <nav class="ox-tabs" aria-label="Pages"><button type="button" data-t="chat" aria-current="page">${svg('chat', 19)}Chat</button><button type="button" data-t="days">${svg('days', 19)}Days</button><button type="button" data-t="wins">${svg('wins', 19)}Wins</button></nav>
      <input type="file" accept="image/*" hidden>
    </div>`;
  const $ = (q) => root.querySelector(q), input = $('.ox-box input'), file = $('input[type=file]'), logBox = $('.ox-log'), scroll = $('.ox-chat .ox-scroll');
  $('.ox-brand i').innerHTML = logoSvg(); silk($('.ox-today canvas'));

  const img = (pic, alt) => { const i = el('img'); i.alt = alt; i.decoding = 'async'; if (pic) Promise.resolve(api.src(pic)).then((u) => { if (u) i.src = u; }).catch(() => {}); return i; };
  const dayOf = (date) => s.days.find((d) => d.date === date);
  const thumb = (d) => img(d?.pic, d ? `${d.label}: ${d.sees || d.step}` : 'Photo');
  const go = (t) => { tab = t; for (const x of root.querySelectorAll('[data-tab]')) x.hidden = x.dataset.tab !== t; for (const b of root.querySelectorAll('.ox-tabs button')) b.toggleAttribute('aria-current', b.dataset.t === t); $('.ox-box').hidden = $('.ox-chips').hidden = t !== 'chat'; drawTab(); if (t === 'chat') down(false); };
  const down = (smooth = true) => { scroll.scrollTo({ top: scroll.scrollHeight, behavior: smooth && !calm ? 'smooth' : 'auto' }); };

  // ---- one chat line ----
  function words(text) { // each word arrives blue and settles, like the film
    const p = el('p', 'ox-say'); let i = 0;
    for (const part of text.split(/(\s+)/)) { if (!part) continue; if (/^\s+$/.test(part)) { p.append(part); continue; } const w = el('span', '', part); w.style.animationDelay = `${Math.min(i++ * 28, 900)}ms`; p.append(w); }
    return p;
  }
  function checkCard(e) {
    const c = e.check, card = el('div', 'ox-card ox-check'), head = el('div', 'ox-row');
    if (c.of) { const bar = el('i'); bar.style.setProperty('--n', `${Math.round((100 * c.n) / c.of)}%`); head.append(el('span', 'ox-pill ox-count', bar, el('b', '', String(c.n)), ` of ${c.of}`)); }
    head.append(el('span', `ox-verdict${c.verdict === 'false' ? '' : ' plain'}`, VERDICT[c.verdict]));
    card.append(el('div', 'ox-small', 'Fact check'), el('q', '', c.quote), head);
    const body = e.text.replace(/^You said "[^]*?"\. Let's check\.\n\n/, '').replace(/\n\n(Not true|Not a waste)\.$/, '');
    for (const p of body.split('\n\n')) card.append(el('p', '', p));
    if (e.days?.length) {
      const list = el('div', 'ox-proof'); list.append(el('div', 'ox-small', 'Photos that prove it'));
      e.days.forEach((date, i) => { const d = dayOf(date); if (d) list.append(el('div', 'ox-row', el('i', '', String(i + 1)), thumb(d), el('b', '', d.label), el('small', '', d.hard ? 'bad day' : 'photo checked'))); });
      card.append(list);
    }
    return card;
  }
  function photoCard(e, prev) { // what the photo check looked at
    const pic = prev?.local ? el('img') : prev?.day ? thumb(dayOf(prev.day)) : null; if (prev?.local) { pic.src = prev.local; pic.alt = 'The photo you sent'; }
    const { sees, answer } = e.look, rows = [["What's in it?", sees ? cap(sees) : "Can't tell"], ['Is that the task?', answer === 'yes' ? 'Yes' : answer === 'no' ? 'No' : 'Took your word'], ['Seen it before?', 'No'], ['Too dark?', 'No']];
    return el('div', 'ox-card ox-look', el('div', 'ox-row', 'Photo check', el('small', '', answer === 'trust' ? 'not sure' : 'AI')), el('div', 'ox-split', pic, el('dl', '', ...rows.map(([a, b]) => el('div', '', el('dt', '', a), el('dd', '', b))))));
  }
  function line(e, prev, next) {
    const box = el('div', `ox-line ${e.who === 'me' ? 'mine' : `k-${e.kind}`}`);
    if (e.who === 'me') {
      if (e.kind === 'photo') { // the check card right after it shows the photo, so don't show it twice
        if (next?.look) return null;
        const p = e.local ? el('img') : e.day ? thumb(dayOf(e.day)) : null; if (e.local) { p.src = e.local; p.alt = 'The photo you sent'; }
        box.append(p ? el('span', 'ox-bub pic', p) : el('span', 'ox-bub', 'Photo, not kept'));
      } else box.append(el('span', 'ox-bub', e.text));
      return box;
    }
    if (e.check) { box.append(checkCard(e)); return box; }
    if (e.look) box.append(photoCard(e, prev?.kind === 'photo' ? prev : null));
    if (e.kind === 'win') { const [a, b] = e.text.split('\n\n'); box.append(el('div', 'ox-done', icon('', 'check', 20, 2.8), el('span', '', a)), el('span', 'ox-fill', (b ?? '').split('.')[0])); return box; }
    if (e.kind === 'memory') { const d = dayOf(e.day); box.append(el('div', 'ox-card ox-memory', d ? thumb(d) : null, el('p', '', e.text))); return box; }
    if (e.kind === 'witness') { const [a, b] = e.text.split('\n\n'); box.append(el('div', 'ox-card ox-note', el('div', 'ox-small', a), el('p', '', b ?? ''))); return box; }
    if (e.kind === 'cheer') { const m = e.text.match(/^(.+?): "([^]*?)"(?:\n\n([^]*))?$/); if (m) { box.append(el('div', 'ox-card ox-pal', el('i', '', m[1][0]), el('div', '', el('div', 'ox-small', m[1]), el('p', '', m[2]))), m[3] ? el('small', 'ox-under', m[3]) : ''); return box; } }
    box.append(words(e.text));
    if (e.kind === 'wins') { const st = el('button', 'ox-stack', ...(e.days ?? []).slice(-3).map((d) => thumb(dayOf(d))), 'Open my wins'); st.type = 'button'; st.onclick = () => go('wins'); box.append(st); }
    return box;
  }

  function drawChat() {
    const list = s.log, key = (e) => `${e.id}|${s.day}`;
    const old = new Map([...logBox.children].map((n) => [n.dataset.k, n])), out = []; let time = null, fresh = false;
    list.forEach((e, i) => {
      if (e.clock !== time) { const k = `t${e.id}`, t = old.get(k) ?? el('time', '', e.clock); t.dataset.k = k; out.push(t); time = e.clock; }
      const next = list[i + 1], k = `${key(e)}${next?.look ? 'L' : ''}`; let n = old.get(k);
      if (!n) { n = line(e, list[i - 1], next); if (!n) return; n.dataset.k = k; if (!first) { n.classList.add('new'); fresh = true; } }
      out.push(n);
    });
    if (s.typing) { const dots = old.get('typing') ?? el('div', 'ox-typing', el('i'), el('i'), el('i')); dots.dataset.k = 'typing'; dots.setAttribute('aria-label', 'Oxygen is typing'); out.push(dots); if (!old.has('typing')) fresh = true; }
    logBox.replaceChildren(...out);
    if (first || fresh) requestAnimationFrame(() => { const last = logBox.lastElementChild; if (last && last.offsetHeight > scroll.clientHeight - 60) scroll.scrollTo({ top: last.offsetTop - 14, behavior: calm || first ? 'auto' : 'smooth' }); else down(!first); first = false; });
  }

  function drawToday() {
    const { today: t, week: w } = s, box = $('.ox-today > div'), won = t.status === 'won', off = t.status === 'rest' || s.hold || s.paused || s.setup;
    $('.ox-today').hidden = s.setup || s.hold;
    const key = JSON.stringify([s.day, t, w.mine, s.paused]); if (key === drawn) return; drawn = key;
    box.replaceChildren(el('span', '', s.day), el('h2', '', won ? "Today's handled." : t.status === 'rest' ? 'Rest day.' : s.paused ? 'Paused.' : `${cap(t.step)}.`));
    if (!won && !off) { const b = el('button', '', icon('', 'camera', 19), 'Take the photo'); b.type = 'button'; b.onclick = () => file.click(); box.append(b); }
    else box.append(el('span', '', won ? `${w.mine} of 6 this week.` : s.paused ? 'Send START when you want me back.' : 'No calls, no alerts.'));
  }

  function drawDays() {
    const box = $('[data-tab=days]'), atom = el('div', 'ox-atom'), r = s.record;
    atom.innerHTML = atomSvg(s.week); atom.append(el('div', '', el('b', '', `${s.week.mine} of 6 this week`), el('small', '', s.friend ? `${s.friend} filled ${s.week.friend} of 2.` : 'A friend can fill the last 2.')));
    const dots = el('div', 'ox-dots', ...s.dots.map((d) => el('i', d))); dots.setAttribute('role', 'img'); dots.setAttribute('aria-label', 'The last 28 days');
    const tabs = el('div', 'ox-filters', ...[['all', 'All'], ['won', 'Done'], ['missed', 'Missed'], ['hard', 'Bad days']].map(([k, t]) => { const b = el('button', '', t); b.type = 'button'; b.setAttribute('aria-pressed', String(filter === k)); b.onclick = () => { filter = k; drawDays(); }; return b; }));
    const rows = s.days.filter((d) => filter === 'all' || (filter === 'hard' ? d.hard : d.status === filter));
    const list = el('div', 'ox-list', ...rows.map((d, i) => {
      const n = el('i', d.status === 'won' ? `c${i % 5}` : '', String(+d.date.slice(8))), won = d.status === 'won';
      return el('div', 'ox-day', n, el('div', '', el('b', '', d.label, d.hard ? el('em', '', 'bad day') : null), el('small', '', won ? (d.hard ? 'Did it anyway' : cap(d.step)) : d.status === 'rest' ? 'Rest day' : 'Missed')), won ? thumb(d) : null, won ? el('span', 'ox-pill', d.trust ? 'Your word' : icon('', 'check', 15, 2.6), d.trust ? '' : 'Checked') : null);
    }));
    box.replaceChildren(el('h2', '', r.of ? `${r.did} of your last ${r.of} days` : 'Every day it counted'), dots, atom, tabs, rows.length ? list : el('p', 'ox-none', 'Nothing here yet.'));
  }

  let ring = 0;
  function drawWins() {
    const box = $('[data-tab=wins]'), won = s.days.filter((d) => d.pic); cancelAnimationFrame(ring);
    if (!won.length) return box.replaceChildren(el('p', 'ox-none', 'Your first photo starts this page.'));
    const orbit = el('div', 'ox-orbit', el('div', '', el('b', '', String(s.total)), el('span', '', s.total === 1 ? 'time you showed up' : 'times you showed up'))), tiles = won.slice(0, 9).map((d) => thumb(d)); orbit.append(...tiles);
    const place = (a) => tiles.forEach((t, i) => { const q = a + (i * 2 * Math.PI) / tiles.length, depth = (Math.sin(q) + 1) / 2; t.style.transform = `translate(-50%,-50%) translate(${(Math.cos(q) * 40).toFixed(2)}cqw,${(Math.sin(q) * 25).toFixed(2)}cqw) scale(${(0.62 + 0.5 * depth).toFixed(3)})`; t.style.zIndex = depth > 0.5 ? 2 : 0; t.style.opacity = (0.55 + 0.45 * depth).toFixed(2); });
    place(0.4);
    const grid = el('div', 'ox-grid', ...won.map((d) => el('figure', '', thumb(d), el('figcaption', '', el('b', '', d.label), d.hard ? `You said "${d.hard}" and did it anyway.` : d.trust ? 'Counted, on your word.' : 'Photo checked.'))));
    box.replaceChildren(orbit, el('p', 'ox-lead', 'On a day you can’t argue back, your wins argue for you.'), grid);
    if (!calm) { const spin = (ms) => { if (!box.isConnected || box.hidden) return; place(0.4 + ms / 9000); ring = requestAnimationFrame(spin); }; ring = requestAnimationFrame(spin); }
  }
  let tabKey = '';
  function drawTab() { const k = JSON.stringify([tab, s?.days, s?.week, filter]); if (!s || k === tabKey) return; tabKey = k; if (tab === 'days') drawDays(); if (tab === 'wins') drawWins(); }

  function draw() {
    root.classList.toggle('ox-serious', s.hold);
    $('.ox-week').textContent = s.setup ? '' : `${s.week.mine} of 6 this week`; $('.ox-week').hidden = s.setup;
    $('.ox-who').textContent = s.setup ? '' : s.name;
    const asked = s.log.at(-1)?.buttons, chips = asked ? asked.map((b) => [b, () => say(b)]) : api.chips ? api.chips(s) : s.setup || s.hold ? [] : ['Bad day', 'Why', 'Rest'].map((t) => [t, () => say(t)]);
    const sig = chips.map((c) => c[0]).join('|'), row = $('.ox-chips');
    if (row.dataset.sig !== sig) { row.dataset.sig = sig; row.replaceChildren(...chips.map(([t, f]) => { const b = el('button', '', t); b.type = 'button'; b.onclick = () => { if (!busy) f(); }; return b; })); }
    drawToday(); drawChat(); drawTab();
  }
  async function refresh() { const n = await api.state(); if (n) { s = n; draw(); } }
  async function run(job) { if (busy) return; busy = true; root.classList.add('ox-busy'); try { await job(); } catch (e) { const w = $('.ox-who'); w.textContent = e?.say ?? "That didn't send. Try again."; busy = false; root.classList.remove('ox-busy'); return; } busy = false; root.classList.remove('ox-busy'); await refresh(); }
  const say = (t) => run(() => api.say(t));

  $('.ox-box').onsubmit = (e) => { e.preventDefault(); const t = input.value.trim(); if (!t || busy) return; input.value = ''; say(t); };
  $('.ox-cam').onclick = () => file.click();
  file.onchange = () => { const f = file.files[0]; file.value = ''; if (f) run(() => api.photo(f)); };
  for (const b of root.querySelectorAll('.ox-tabs button')) b.onclick = () => go(b.dataset.t);
  return { refresh, go, reset() { first = true; logBox.replaceChildren(); tabKey = ''; go('chat'); } };
}
