// The week, drawn as an oxygen atom.
// Real oxygen has 6 outer electrons and needs 8 to be stable, so it bonds.
// Your week: 6 spots only you can fill (6 days out of 7, so one day off is built in),
// and 2 spots only a friend can fill, by sending you a line.
import { weekOf } from './time.js';

export const MINE = 6, FRIENDS = 2;

export function week(user, date) {
  const w = weekOf(date);
  const mine = Math.min(MINE, new Set(user.wins.filter((x) => weekOf(x.date) === w).map((x) => x.date)).size);
  const friend = Math.min(FRIENDS, new Set(user.cheers.filter((d) => weekOf(d) === w)).size);
  return { mine, friend, stable: mine === MINE && friend === FRIENDS };
}

// Order the 8 spots like a Lewis structure: two full pairs, then two spots that each wait for a partner.
export const SPOTS = [
  { deg: -103, who: 'me' }, { deg: -77, who: 'me' }, { deg: 167, who: 'me' }, { deg: 193, who: 'me' },
  { deg: -13, who: 'me' }, { deg: 103, who: 'me' }, { deg: 13, who: 'friend' }, { deg: 77, who: 'friend' },
];

export function atomSvg({ mine = 6, friend = 0 } = {}, c = {}) {
  const { line = '#0a2a4d', electron = '#ffc400', core = '#0a2a4d', spark = '#fff', bg = 'none', label } = c;
  const at = (deg, r) => [100 + r * Math.cos((deg * Math.PI) / 180), 100 + r * Math.sin((deg * Math.PI) / 180)].map((n) => n.toFixed(1));
  let i = 0, j = 0, dots = '';
  for (const s of SPOTS) {
    const on = s.who === 'me' ? i++ < mine : j++ < friend;
    const [x, y] = at(s.deg, 80);
    dots += `<circle cx="${x}" cy="${y}" r="${on ? 10 : 8.5}" fill="${on ? electron : bg === 'none' ? 'var(--atom-gap,#8fd0ff)' : bg}" stroke="${line}" stroke-width="${on ? 3.5 : 3}"${on ? '' : ' stroke-dasharray="4 3.4"'}/>`;
  }
  const inner = [[-90, 45], [90, 45]].map(([d, r]) => { const [x, y] = at(d, r); return `<circle cx="${x}" cy="${y}" r="5.5" fill="${line}"/>`; }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" role="img" aria-label="${label || `Oxygen atom: ${mine} of 6 of your spots filled, ${friend} of 2 friend spots filled`}">`
    + (bg === 'none' ? '' : `<rect width="200" height="200" rx="44" fill="${bg}"/>`)
    + `<circle cx="100" cy="100" r="80" fill="none" stroke="${line}" stroke-width="3.5"/><circle cx="100" cy="100" r="45" fill="none" stroke="${line}" stroke-width="3.5"/>${inner}`
    + `<circle cx="100" cy="100" r="25" fill="${core}"/><path d="M100 82c2.4 11.6 6.4 15.600 18 18-11.600 2.400-15.600 6.400-18 18-2.400-11.600-6.400-15.600-18-18 11.600-2.400 15.600-6.400 18-18z" fill="${spark}"/>${dots}</svg>`;
}

// The logo: the same atom, thicker, so it still reads at the size of an app icon.
export function logoSvg({ line = '#0a2a4d', electron = '#ffc400', bg = 'none', spark = '#fff' } = {}) {
  const dots = SPOTS.map((s) => {
    const x = (100 + 74 * Math.cos((s.deg * Math.PI) / 180)).toFixed(1), y = (100 + 74 * Math.sin((s.deg * Math.PI) / 180)).toFixed(1);
    return s.who === 'me' ? `<circle cx="${x}" cy="${y}" r="15" fill="${electron}" stroke="${line}" stroke-width="7"/>` : `<circle cx="${x}" cy="${y}" r="12.5" fill="${bg === 'none' ? 'var(--atom-gap,#8fd0ff)' : bg}" stroke="${line}" stroke-width="6"/>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" role="img" aria-label="Oxygen logo">${bg === 'none' ? '' : `<rect width="200" height="200" fill="${bg}"/>`}`
    + `<circle cx="100" cy="100" r="74" fill="none" stroke="${line}" stroke-width="8"/><circle cx="100" cy="100" r="38" fill="${line}"/><path d="M100 70c4 19.300 10.700 26 30 30-19.300 4-26 10.700-30 30-4-19.300-10.700-26-30-30 19.300-4 26-10.700 30-30z" fill="${spark}"/>${dots}</svg>`;
}
