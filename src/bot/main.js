import { existsSync, readFileSync, appendFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { openStore } from './store.js';
import { makeBot } from './telegram.js';
import { loadAI } from './models.js';

if (existsSync('.env')) {
  for (const line of readFileSync('.env', 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);
    if (m && m[2] && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}
const token = process.env.TELEGRAM_TOKEN;
if (!token) { console.error('No TELEGRAM_TOKEN yet. Copy .env.example to .env and paste it in. See docs/SETUP.md.'); process.exit(1); }
if (!process.env.OXYGEN_KEY) {
  process.env.OXYGEN_KEY = randomBytes(32).toString('hex');
  appendFileSync('.env', `\nOXYGEN_KEY=${process.env.OXYGEN_KEY}\n`);
}
let ai = null;
if (process.env.AI !== 'off') {
  console.log('Loading the free AI. The first time downloads about 50 MB.');
  try { ai = await loadAI((job, e) => console.log(`AI ${job} failed, using my own rules:`, e.message)); } catch (e) { console.log('The AI could not load:', e.message); }
}
console.log(ai ? 'AI is ON. It runs on this computer.' : 'AI is OFF. Photos are taken on trust, and never used as proof.');
const store = openStore('data/oxygen.bin', process.env.OXYGEN_KEY);
makeBot({ token, store, ai, tz: process.env.TIMEZONE || 'America/New_York', api: process.env.TELEGRAM_API || undefined }).run().catch((e) => { console.error('Could not start.', e.message); process.exit(1); });
