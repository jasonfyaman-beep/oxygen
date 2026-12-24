// Stress test: fake teens living random months. After every message we check the promises Oxygen makes.
// Run: npm run sim            (1,000 teens x 30 days)
//      npm run sim -- 200 60  (200 teens x 60 days)
import { Oxygen, newUser } from '../src/core/engine.js';
import { canPing, local } from '../src/core/time.js';
import { rng, MONDAY, MIN } from './helpers.js';

const STYLES = { steady: [0.85, 0.05], shaky: [0.45, 0.3], struggling: [0.15, 0.5], ghost: [0.02, 0.02], chaotic: [0.4, 0.4] };
const MOODS = ["i'm so tired", 'today sucks', 'later', 'in a bit', 'done', 'rest', 'wins', 'help', 'ok', 'SECRET my parents are fighting, bad day', 'pause', 'start', 'i can never stay consistent', 'this week was a waste', 'i missed a day so whats the point', "i can't do it when i'm sad", 'nobody cares', "i'm so lazy", 'why', 'just stand up, you got this'];
const LINES = ['get up', 'you got this', 'pathetic', 'proud of you', 'who dis', 'STOP', 'yes'];

export async function simulate(teens = 1000, days = 30, seed = 1) {
  const s = { teens, days, messages: 0, wins: 0, comebacks: 0, alerts: 0, callouts: 0, safety: 0, factChecks: 0, saidNotTrue: 0, saidMostlyTrue: 0, onTrust: 0, broken: [], maxPerDay: 0 };
  const names = Object.keys(STYLES);
  for (let i = 0; i < teens; i++) {
    const r = rng(seed * 100003 + i), style = names[i % names.length], [doIt, talk] = STYLES[style];
    const tz = ['America/New_York', 'America/Los_Angeles', 'Asia/Kolkata', 'Europe/London'][i % 4];
    let now = MONDAY + Math.floor(r() * 7) * 1440 * MIN, replying = false, crisis = false, calmUntil = 0;
    const perDay = {}, bad = (why) => s.broken.length < 20 && s.broken.push(`teen ${i} (${style}) ${local(now, tz).date} ${local(now, tz).min}: ${why}`);
    const u = newUser({ name: 'Sam', tz, askAt: ['06:30', '06:50', '07:45', '10:30'][i % 4], friend: i % 5 ? 'Riley' : null, friendOk: r() < 0.7, school: i % 3 ? undefined : null });
    const ai = i % 2 ? null : {
      checkPhoto: async () => { const x = r(); return x < 0.7 ? { answer: 'yes', sure: 0.9, sees: 'a bed', private: false } : x < 0.8 ? { answer: 'no', sure: 0.9, sees: 'a cat', private: false } : x < 0.9 ? { answer: 'unclear', sure: 0.4, sees: '', private: false } : x < 0.93 ? { answer: 'yes', sure: 1, sees: '', private: true } : null; },
      read: async () => (r() < 0.1 ? null : { kind: ['chat', 'bad_day', 'excuse', 'rest'][Math.floor(r() * 4)], danger: false }),
      callout: async () => null, ladder: async () => null,
    };
    const ox = new Oxygen({ ai, now: () => now, send: async (m) => {
      s.messages++;
      if (typeof m.text !== 'string' || !m.text || /undefined|NaN|null|\[object/.test(m.text)) bad(`broken text: ${m.text}`);
      if (m.text.length > 1000) bad('too long');
      if (m.check) { // recount by hand, a different way from the app, and compare
        const c = m.check; s.factChecks++; if (c.verdict === 'false') s.saidNotTrue++; if (c.verdict === 'true') s.saidMostlyTrue++;
        const today = local(now, tz).date, ago = (n) => new Date(Date.parse(today + 'T12:00Z') - n * 864e5).toISOString().slice(0, 10);
        let did = 0, asked = 0; for (let n = 0; n <= 30; n++) { const st = u.days[ago(n)]?.status; if (st === 'won') did++; if (st === 'won' || st === 'missed') asked++; }
        if (['never', 'label'].includes(c.claim) && (c.n !== did || c.of !== asked)) bad(`fact check said ${c.n} of ${c.of}, really ${did} of ${asked}`);
        if (c.of !== null && c.n > c.of) bad('counted more wins than days');
        if (c.verdict === 'false' && c.of && c.n / c.of < 0.5) bad('flattered them');
        if (c.exhibits.some((w) => w.trust)) bad('used an unchecked photo as proof');
      }
      if (m.first && !canPing(u, now)) bad(`texted first during quiet or school hours: ${m.kind}`);
      if (m.first && u.paused) bad(`texted first while paused: ${m.kind}`);
      if (crisis && !['safety', 'reply', 'invite'].includes(m.kind)) bad(`sent "${m.kind}" after a serious message`);
      if (crisis && m.to === 'friend' && !['reply', 'invite'].includes(m.kind)) bad('told the friend something after a serious message');
      if (now < calmUntil && ['callout', 'alert', 'consequence'].includes(m.kind)) bad(`sent "${m.kind}" within 3 days of a serious message`);
      if (m.to === 'friend') {
        if (!u.friend?.ok && !['invite', 'reply'].includes(m.kind)) bad('texted a friend who had not said yes');
        if (/SECRET|bed|blanket|parents/i.test(m.text) || m.photo || m.album) bad('leaked private info to the friend');
      }
      if (m.first && m.kind !== 'cheer') { const k = local(now, tz).date + m.to; perDay[k] = (perDay[k] || 0) + 1; s.maxPerDay = Math.max(s.maxPerDay, perDay[k]); if (m.kind === 'alert') { const a = k + 'alert'; if (perDay[a]) bad('told the friend twice'); perDay[a] = 1; } }
      if (m.kind === 'alert') s.alerts++; if (m.kind === 'callout') s.callouts++; if (m.kind === 'safety') s.safety++; if (m.kind === 'comeback') s.comebacks++;
    } });
    const end = now + days * 1440 * MIN;
    while (now < end) {
      now += (5 + Math.floor(r() * 10)) * MIN;
      await ox.tick(u);
      const open = u.days[local(now, tz).date]?.stage;
      const awake = local(now, tz).min > 380 && local(now, tz).min < 1400;
      if (awake && ['asked', 'called', 'told', 'evening'].includes(open) && r() < doIt * 0.2) {
        await ox.photo(u, { gray: r() < 0.05 ? Array(272).fill(9) : Array.from({ length: 272 }, () => r() * 255), image: {}, ref: 'x' });
      }
      if (awake && r() < talk * 0.02) { const line = MOODS[Math.floor(r() * MOODS.length)]; if (line === 'start' && crisis) { crisis = false; calmUntil = now + 72 * 60 * MIN; } await ox.text(u, line); }
      if (awake && r() < 0.00002 * days) { crisis = true; await ox.text(u, 'i want to die'); }
      if (crisis && r() < 0.003) { crisis = false; calmUntil = now + 72 * 60 * MIN; await ox.text(u, 'START'); }
      if (awake && u.friend && r() < 0.004) await ox.friendText(u, LINES[Math.floor(r() * LINES.length)]);
      const dates = u.wins.map((w) => w.date); if (new Set(dates).size !== dates.length) bad('counted one day twice');
    }
    for (const d of Object.values(u.days)) if (!['open', 'won', 'missed', 'rest', 'off'].includes(d.status)) bad('stuck day');
    s.wins += u.wins.length; s.onTrust += u.wins.filter((w) => w.trust).length;
  }
  return s;
}

if (process.argv[1]?.endsWith('sim.js')) {
  const t0 = Date.now(), s = await simulate(+process.argv[2] || 1000, +process.argv[3] || 30);
  const { broken, ...rest } = s;
  console.log(rest); console.log(`${((Date.now() - t0) / 1000).toFixed(1)}s`);
  console.log(broken.length ? `BROKEN PROMISES:\n${broken.join('\n')}` : 'Broken promises: 0');
  process.exit(broken.length ? 1 : 0);
}
