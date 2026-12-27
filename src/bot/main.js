import { existsSync, readFileSync, appendFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { openStore } from './store.js';
import { makeBot } from './telegram.js';
import { loadAI } from './models.js';
import { serveApp, linkKey } from './app-server.js';
import { openTunnel } from './tunnel.js';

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
let cards = null;
if (process.env.CARDS !== 'off') try { cards = await (await import('./cards.js')).loadCards(); } catch (e) { console.log('Designed cards are off, sending plain texts:', e.message); }
const bot = makeBot({ token, store, ai, cards, tz: process.env.TIMEZONE || 'America/New_York', api: process.env.TELEGRAM_API || undefined });

let tunnel = null;
if (process.env.APP !== 'off') try {
  const app = await serveApp({ token, secret: process.env.OXYGEN_KEY, hooks: bot.app, port: +process.env.APP_PORT || 4322 });
  const links = () => bot.people().map((p) => `  ${p.name}: http://localhost:${app.port}/#k=${linkKey(p.id, process.env.OXYGEN_KEY)}`);
  console.log(links().length ? `The Oxygen app, on this computer only. These links are private:\n${links().join('\n')}` : 'Finish setup in Telegram, then start Oxygen again to get your app link.');
  if (process.env.APP === 'phone') {
    console.log('Opening the app inside Telegram...');
    tunnel = openTunnel(app.port, console.log);
    tunnel.url.then((url) => bot.setAppUrl(url)).then(() => console.log('Ready. In Telegram, tap "Open Oxygen" next to the message box.')).catch((e) => console.log('The app could not open inside Telegram. Texts still work.', e.message));
  } else bot.setAppUrl(null).catch(() => {});
} catch (e) { console.log('The app could not start. Texts still work.', e.message); }
process.on('exit', () => tunnel?.stop());
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit(0));
bot.run().catch((e) => { console.error('Could not start.', e.message); process.exit(1); });
