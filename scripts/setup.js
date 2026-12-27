// Asks for the Telegram token once, checks it with Telegram, and saves it in .env on this computer.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';

const api = process.env.TELEGRAM_API || 'https://api.telegram.org';
const env = existsSync('.env') ? readFileSync('.env', 'utf8') : '';
if (/^TELEGRAM_TOKEN=\S+/m.test(env)) process.exit(0);

console.log(`
  Oxygen needs a bot token. Get one in about a minute:

  1. In Telegram, open @BotFather (blue check).
  2. Send  /newbot  and pick a name.
  3. Pick a username that ends in "bot".
  4. Copy the long token it sends you.

  Paste it below and press Enter. It stays on this computer. Don't share it.
`);
const rl = createInterface({ input: process.stdin, output: process.stdout });
const lines = rl[Symbol.asyncIterator]();
for (;;) {
  process.stdout.write('  Token: ');
  const { value, done } = await lines.next();
  if (done) process.exit(1);
  const token = value.match(/\d{5,}:[\w-]{30,}/)?.[0]; // works even if the whole BotFather message was pasted
  if (!token) { console.log('  That doesn\'t look like a token. It has numbers, a colon, then a long mix of letters.\n'); continue; }
  let r; try { r = await (await fetch(`${api}/bot${token}/getMe`)).json(); } catch { console.log('  I can\'t reach Telegram. Check your internet and paste it again.\n'); continue; }
  if (!r.ok) { console.log('  Telegram says that token is wrong. Copy it again.\n'); continue; }
  const rest = env.split(/\r?\n/).filter((l) => l && !l.startsWith('TELEGRAM_TOKEN='));
  if (!rest.some((l) => l.startsWith('TIMEZONE='))) rest.push('TIMEZONE=America/New_York');
  writeFileSync('.env', [`TELEGRAM_TOKEN=${token}`, ...rest, ''].join('\n'));
  console.log(`\n  It works. Your bot is @${r.result.username}.\n  When it says "Oxygen is running", open  https://t.me/${r.result.username}  on your phone and press Start.\n`);
  if (process.stdin.isTTY) {
    process.stdout.write('  Want the Oxygen app to open inside Telegram on your phone too? While Oxygen runs, it uses a free\n  Cloudflare link to this computer, and downloads their small tool once. Type y or n: ');
    const yes = /^\s*y/i.test((await lines.next()).value ?? '');
    if (yes) writeFileSync('.env', `${readFileSync('.env', 'utf8')}APP=phone\n`);
    console.log(yes ? '\n  OK. Look for the "Open Oxygen" button in the chat.\n' : '\n  OK. It opens on this computer only. You still get every text.\n');
  }
  break;
}
rl.close();
