// Turns Oxygen's big messages into pictures that look like the app, so a plain Telegram chat gets the same look.
// Runs on this computer. If it can't load, the bot sends the same words as normal texts.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import jpeg from 'jpeg-js';
import { atomSvg, logoSvg, week } from '../core/atom.js';
import { addDays, niceDate } from '../core/time.js';

const file = (n) => fileURLToPath(new URL(`./assets/${n}`, import.meta.url));
const WIDTH = JSON.parse(readFileSync(file('widths.json'), 'utf8')), SILK = readFileSync(file('silk.jpg')).toString('base64');
const INK = '#0a2a4d', SOFT = '#587089', W = 1080, PAD = 54, IN = PAD + 52;
const esc = (s) => String(s).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c]).replace(/[^\n\x20-\u024f\u2010-\u2026]/g, ''); // the font has no emoji
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const TRACK = { regular: -0.016, bold: -0.036 };
const wide = (s, size, f) => [...s].reduce((a, c) => a + (WIDTH[f][c] ?? 0.6) + TRACK[f], 0) * size;
export function wrap(text, size, f, max, lines = 9) {
  const out = []; let row = '';
  for (let w of String(text).split(/\s+/).filter(Boolean)) {
    while (wide(w, size, f) > max) { let n = w.length - 1; while (n > 1 && wide(w.slice(0, n), size, f) > max) n--; if (row) { out.push(row); row = ''; } out.push(w.slice(0, n)); w = w.slice(n); }
    if (row && wide(`${row} ${w}`, size, f) > max) { out.push(row); row = w; } else row = row ? `${row} ${w}` : w;
  }
  if (row) out.push(row);
  if (out.length > lines) { out.length = lines; out[lines - 1] = `${out[lines - 1].slice(0, -2)}…`; }
  return out;
}
const text = (x, y, s, size, { f = 'regular', fill = INK, anchor = 'start' } = {}) => `<text x="${x}" y="${y}" font-family="${f === 'bold' ? 'GeistBold' : 'Geist'}" font-size="${size}" letter-spacing="${(TRACK[f] * size).toFixed(2)}" fill="${fill}" text-anchor="${anchor}">${esc(s)}</text>`;
const pic = (id, x, y, w, h, r, b64) => `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/></clipPath><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="#dcebf8"/><image clip-path="url(#${id})" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice" href="data:image/jpeg;base64,${b64}"/>`;
const mark = (x, y, size, o) => `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 200 200">${logoSvg({ bg: '#fff', ...o }).replace(/^<svg[^>]*>|<\/svg>$/g, '').replace(/<rect[^>]*\/>/, '')}</svg>`;
const pill = (x, y, s, size, bg = '#ffc400', fg = INK) => { const w = wide(s, size, 'bold') + size * 1.3; return { w, svg: `<rect x="${x}" y="${y}" width="${w}" height="${size * 1.75}" rx="${size * 0.45}" fill="${bg}"/>${text(x + size * 0.65, y + size * 1.22, s, size, { f: 'bold', fill: fg })}` }; };
// White panel on the folded blue light, with a soft shadow.
const page = (h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${h}" viewBox="0 0 ${W} ${h}"><defs><filter id="sh" x="-20%" y="-20%" width="140%" height="150%"><feGaussianBlur stdDeviation="26"/></filter></defs><image x="0" y="0" width="${W}" height="${h}" preserveAspectRatio="xMidYMid slice" href="data:image/jpeg;base64,${SILK}"/>${body}</svg>`;
const panel = (y, h) => `<rect x="${PAD}" y="${y + 26}" width="${W - 2 * PAD}" height="${h - 10}" rx="48" fill="#0a3a6d" opacity=".26" filter="url(#sh)"/><rect x="${PAD}" y="${y}" width="${W - 2 * PAD}" height="${h}" rx="48" fill="#fff"/>`;
const top = (right) => mark(IN, 96, 62) + text(IN + 78, 141, 'Oxygen', 42, { f: 'bold' }) + (right ? text(W - IN, 139, right, 31, { fill: SOFT, anchor: 'end' }) : '');

function dots(u, date, y) {
  const gap = 12, r = (W - 2 * IN - 13 * gap) / 28;
  return Array.from({ length: 28 }, (_, i) => {
    const x = addDays(date, i - 27), d = u.days[x], w = u.wins.find((v) => v.date === x), cx = IN + r + (i % 14) * (2 * r + gap), cy = y + r + Math.floor(i / 14) * (2 * r + gap), at = `cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}"`;
    if (d?.status === 'won' && w?.trust) return `<circle ${at} r="${r - 2}" fill="#fff" stroke="#ffc400" stroke-width="4"/><path d="M${cx} ${cy - r}a${r} ${r} 0 0 0 0 ${2 * r}z" fill="#ffc400"/>`;
    if (d?.status === 'won') return `<circle ${at} r="${r}" fill="#ffc400"/><circle cx="${(cx - r * 0.3).toFixed(1)}" cy="${(cy - r * 0.34).toFixed(1)}" r="${r * 0.42}" fill="#ffe38a" opacity=".75"/>`;
    return `<circle ${at} r="${r - 2}" fill="none" stroke="${d?.status === 'missed' ? '#a9bfd4' : '#dfe9f2'}" stroke-width="${d?.status === 'missed' ? 4 : 2.5}"/>`;
  }).join('') + `<!--${y + 4 * r + gap}-->`;
}
const dotsHigh = ((W - 2 * IN - 13 * 12) / 28) * 4 + 12;

const VERDICT = { false: 'Not true.', half: 'Half true.', true: 'Mostly true, for now.', unknown: 'Too early to say.', uncheckable: "Can't be checked." };
export function checkCard(u, c, photos) {
  const q = wrap(`“${c.quote}”`, 56, 'bold', W - 2 * IN, 3); let y = 232, b = '';
  q.forEach((l) => { b += text(IN, y, l, 56, { f: 'bold' }); y += 66; });
  y += 14; const v = pill(0, 0, VERDICT[c.verdict], 40, c.verdict === 'false' ? '#ffc400' : INK, c.verdict === 'false' ? INK : '#fff');
  if (c.of) {
    const big = `${c.n} of ${c.of}`; b += text(IN - 5, y + 104, big, 134, { f: 'bold' }); y += 140;
    b += text(IN, y + 14, c.unit + (c.checked ? `, ${c.checked} with a checked photo` : ''), 33, { fill: SOFT }); b += `<g transform="translate(${W - IN - v.w} ${y - 112})">${v.svg}</g>`; y += 62;
  } else { b += `<g transform="translate(${IN} ${y - 20})">${v.svg}</g>`; y += 88; }
  b += dots(u, c.date, y); y += dotsHigh + 34;
  const have = c.exhibits.map((w, i) => [w, photos[i]]).filter((p) => p[1]);
  if (have.length) {
    const g = 20, w = (W - 2 * IN - g * 2) / 3, h = w * 0.78;
    have.forEach(([win, p], i) => { const x = IN + i * (w + g); b += pic(`p${i}`, x, y, w, h, 24, p) + text(x + 4, y + h + 42, niceDate(win.date), 29, { f: 'bold' }) + text(x + 4, y + h + 78, win.hard ? 'on a bad day' : 'photo checked', 26, { fill: SOFT }); });
    y += h + 94;
  }
  const end = y + 20; return page(end + PAD, panel(PAD, end - PAD) + top('Fact check') + b);
}
export function askCard(u, step, date) {
  const s = wrap(`${cap(step)}.`, 104, 'bold', 640, 3), k = week(u, date); let y = 300, b = '';
  s.forEach((l) => { b += text(IN - 4, y, l, 104, { f: 'bold' }); y += 108; });
  const h = Math.max(y + 96, 620);
  b += text(IN, h - 74, 'One photo. That’s the whole job.', 36, { fill: SOFT });
  b += `<svg x="${W - IN - 236}" y="${h - 350}" width="236" height="236" viewBox="0 0 200 200">${atomSvg(k, { bg: '#fff' }).replace(/^<svg[^>]*>|<\/svg>$/g, '').replace(/<rect[^>]*\/>/, '')}</svg>` + text(W - IN - 118, h - 74, `${k.mine} of 6`, 33, { f: 'bold', anchor: 'middle' });
  return page(h + PAD, panel(PAD, h - PAD) + top(niceDate(date)) + b);
}
export function winCard(u, w, photo) {
  const k = week(u, w.date), line = w.hard ? 'You did that on a bad day.' : w.rung === 2 ? 'Tiny still counts.' : 'Done. Today’s handled.', y = 190, ph = 596;
  const say = wrap(line, 54, 'bold', W - 2 * IN, 2), v = pill(0, 0, `${k.mine} of 6 this week`, 36); let b = pic('w', IN - 18, y, W - 2 * IN + 36, ph, 34, photo), t = y + ph + 88;
  say.forEach((l) => { b += text(IN, t, l, 54, { f: 'bold' }); t += 62; });
  b += text(IN, t + 6, w.trust ? 'Counted, on your word' : `Photo checked: ${w.sees}`, 33, { fill: SOFT }) + `<g transform="translate(${W - IN - v.w} ${t - 34})">${v.svg}</g>`;
  const h = t + 66; return page(h + PAD, panel(PAD, h - PAD) + top(niceDate(w.date)) + b);
}

export async function loadCards() {
  const { Resvg } = await import('@resvg/resvg-js');
  const draw = (svg) => { const r = new Resvg(svg, { font: { fontFiles: [file('geist-regular.ttf'), file('geist-bold.ttf')], loadSystemFonts: false, defaultFontFamily: 'Geist' } }).render(); return Buffer.from(jpeg.encode({ data: r.pixels, width: r.width, height: r.height }, 91).data); };
  draw(page(200, '')); // fail now, not in the middle of a message
  return { check: (...a) => draw(checkCard(...a)), ask: (...a) => draw(askCard(...a)), win: (...a) => draw(winCard(...a)) };
}
