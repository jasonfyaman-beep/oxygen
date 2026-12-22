// The web demo's doorway to the AI (a Vercel function). The key stays here, on the server.
// It accepts four fixed jobs, never a free-form prompt, so nobody can borrow the key for something else.
import { makeAI } from '../src/core/ai.js';
import { askFromEnv } from '../src/bot/env-ai.js';

const MAX_IMAGE = 1_500_000, PER_PERSON = 30, PER_HOUR = 300, HOUR = 3600e3;
const hits = new Map(); let total = { at: 0, n: 0 };
const allowed = (ip, now = Date.now()) => {
  if (now - total.at > HOUR) { total = { at: now, n: 0 }; hits.clear(); }
  const n = (hits.get(ip) ?? 0) + 1; hits.set(ip, n);
  return n <= PER_PERSON && ++total.n <= PER_HOUR;
};
const text = (v) => (typeof v === 'string' ? v.slice(0, 600) : '');

export default async function handler(req, res) {
  res.setHeader('cache-control', 'no-store');
  const ask = askFromEnv();
  if (req.method === 'GET') return res.status(200).json({ on: !!ask });
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  if (!ask) return res.status(503).json({ error: 'AI is off' });
  const { job, args = {}, image } = req.body ?? {};
  if (!['photo', 'read', 'callout', 'ladder'].includes(job)) return res.status(400).json({ error: 'unknown job' });
  if (job === 'photo') {
    if (!image || typeof image.base64 !== 'string' || !/^image\/(jpeg|png|webp)$/.test(image.type)) return res.status(400).json({ error: 'needs a photo' });
    if (image.base64.length > MAX_IMAGE) return res.status(413).json({ error: 'photo too big' });
  }
  const ip = String(req.headers['x-forwarded-for'] ?? 'none').split(',')[0].trim();
  if (!allowed(ip)) return res.status(429).json({ error: 'slow down' });
  const ai = makeAI(ask), a = args ?? {};
  const result = job === 'photo' ? await ai.checkPhoto({ image, step: text(a.step), proof: text(a.proof), hand: a.hand === true })
    : job === 'read' ? await ai.read({ text: text(a.text), step: text(a.step) })
    : job === 'ladder' ? await ai.ladder(text(a.task))
    : await ai.callout({ name: text(a.name), step: text(a.step), tiny: text(a.tiny), asked: text(a.asked), now: text(a.now), wins: Number(a.wins) || 0, lastWin: text(a.lastWin) });
  return res.status(200).json({ result });
}
