import { existsSync, readFileSync, appendFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { openStore } from './store.js';
import { makeBot } from './telegram.js';
import { aiFromEnv } from './env-ai.js';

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
const ai = aiFromEnv((job, e) => console.log(`AI ${job} failed, using my own rules:`, e.message));
console.log(ai ? 'AI is ON.' : 'AI is OFF (no key). Photos are taken on trust. Add AI_KEY to .env to turn it on.');
const store = openStore('data/oxygen.bin', process.env.OXYGEN_KEY);
makeBot({ token, store, ai, tz: process.env.TIMEZONE || 'America/New_York', api: process.env.TELEGRAM_API || undefined }).run().catch((e) => { console.error('Could not start.', e.message); process.exit(1); });
