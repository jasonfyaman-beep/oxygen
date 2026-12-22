import jpeg from 'jpeg-js';
import { Oxygen, newUser } from '../src/core/engine.js';
import { shrink } from '../src/core/photo.js';

export const MIN = 60000, HOUR = 60 * MIN;
// Mon Dec 21 2026, 5:00 AM in New York
export const MONDAY = Date.parse('2026-12-21T10:00:00Z');

export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; }; }

// A made-up "photo": soft random blobs, so each seed looks like a different scene.
export function pixels(seed, { w = 320, h = 240, noise = 0, light = 1, shift = 0 } = {}) {
  const r = rng(seed), n = rng(seed * 7 + noise * 13 + shift * 31 + 1), blobs = Array.from({ length: 22 }, () => [r() * w, r() * h, w * (0.05 + r() * 0.16), r() * 255]);
  const d = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let s = 0, t = 0;
    for (const [bx, by, br, bv] of blobs) { const g = Math.exp(-((x + shift - bx) ** 2 + (y - by) ** 2) / (2 * br * br)); s += g * bv; t += g; }
    const v = Math.max(0, Math.min(255, (s / (t + 0.05)) * light + (n() - 0.5) * noise)), k = (y * w + x) * 4;
    d[k] = v; d[k + 1] = v * 0.9; d[k + 2] = v * 0.8; d[k + 3] = 255;
  }
  return { data: d, width: w, height: h };
}
export const jpg = (px, q = 80) => jpeg.encode(px, q).data;
export const grayOf = (px) => shrink(px.data, px.width, px.height);
export const photo = (seed, o) => ({ gray: grayOf(pixels(seed, { w: 90, h: 80, ...o })), image: { base64: '' }, ref: 'p' + seed });

export function rig({ user = {}, ai = null, start = MONDAY } = {}) {
  const out = [], clock = { t: start };
  const ox = new Oxygen({ ai, now: () => clock.t, send: async (m) => out.push({ ...m, user: undefined, at: clock.t }) });
  const u = newUser({ name: 'Sam', friend: 'Riley', ...user });
  return {
    ox, u, out, clock,
    async run(ms) { const end = clock.t + ms; while (clock.t < end) { clock.t += MIN; await ox.tick(u); } },
    async until(hhmm) { const [h, m] = hhmm.split(':').map(Number); for (let i = 0; i < 1500; i++) { clock.t += MIN; await ox.tick(u); const s = new Date(clock.t).toLocaleTimeString('en-GB', { timeZone: u.tz, hour: '2-digit', minute: '2-digit' }); if (s === `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`) return; } throw new Error('never'); },
    kinds: (to) => out.filter((m) => !to || m.to === to).map((m) => m.kind),
    last: () => out.at(-1),
  };
}
export const fakeAI = (o = {}) => ({ checkPhoto: async () => ({ answer: 'yes', sure: 0.95, sees: 'a made bed', private: false }), read: async () => ({ kind: 'chat', danger: false }), callout: async () => null, ladder: async () => null, ...o });
