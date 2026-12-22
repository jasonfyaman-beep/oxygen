import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawn } from 'node:child_process';
import { fakeTelegram } from './fake-telegram.js';
import { makeBot } from '../src/bot/telegram.js';
import { openStore } from '../src/bot/store.js';
import { fakeAI, MONDAY, MIN, HOUR } from './helpers.js';
import handler from '../api/ai.js';

const KEY = 'ab'.repeat(32), SAM = 11, RILEY = 22;
async function world(ai = fakeAI()) {
  const tg = await fakeTelegram(), clock = { t: MONDAY }, file = join(mkdtempSync(join(tmpdir(), 'ox-')), 'o.bin'), logs = [];
  const make = () => makeBot({ token: tg.token, api: tg.url, store: openStore(file, KEY), ai, now: () => clock.t, log: (...a) => logs.push(a.join(' ')) });
  const w = { tg, clock, file, logs, bot: make(), remake: async () => { w.bot = make(); await w.bot.start(); } };
  await w.bot.start();
  w.pump = async () => { while (await w.bot.poll(0)); await w.bot.tick(); };
  w.go = async (chat, text) => { tg.say(chat, text); await w.pump(); };
  w.wait = async (ms) => { const end = clock.t + ms; while (clock.t < end) { clock.t += 5 * MIN; await w.bot.tick(); } };
  return w;
}
async function joined(w) {
  for (const s of ['/start', 'Yes', 'Sam', 'Make my bed', '6:50', 'no YouTube today', 'Riley']) await w.go(SAM, s);
  const link = w.tg.to(SAM).map((m) => m.text).find((t) => /start=bond_/.test(t)).match(/start=(bond_[\w-]+)/)[1];
  await w.go(RILEY, `/start ${link}`); await w.go(RILEY, 'yes');
  return link;
}

test('whole story over real HTTP: setup, friend joins, skip, alert, friend line, comeback, gallery', async () => {
  const w = await world(), link = await joined(w);
  assert.match(w.tg.to(RILEY)[0].text, /AI bot/);
  await w.wait(3 * HOUR); // 5:00 -> 8:00
  assert.match(w.tg.to(RILEY).at(-1).text, /Sam skipped today/);
  await w.wait(7 * HOUR);
  await w.go(RILEY, 'get up man');
  assert.match(w.tg.to(SAM).at(-1).text, /Riley: "get up man"/);
  w.tg.pic(SAM, 1); await w.pump();
  assert.match(w.tg.to(SAM).at(-1).text, /Late counts[\s\S]*●○○○○○  \+  ●○/);
  assert.match(w.tg.to(RILEY).at(-1).text, /came back/);
  await w.go(SAM, 'wins');
  assert.equal(w.tg.to(SAM).at(-1).method, 'sendPhoto');
  assert.equal(w.tg.to(RILEY).some((m) => m.photo || m.media), false);
  await w.go(33, `/start ${link}`);
  assert.match(w.tg.to(33).at(-1).text, /doesn't work/); // links work once
  assert.deepEqual(w.logs.filter((l) => /fail|error/i.test(l)), []);
  w.tg.close();
});

test('survives a restart, and the saved file is unreadable without the key', async () => {
  const w = await world(); await joined(w); await w.wait(2 * HOUR);
  const n = w.tg.to(SAM).length;
  await w.remake(); await w.pump();
  assert.equal(w.tg.to(SAM).length, n, 'no repeated messages after restart');
  const raw = readFileSync(w.file).toString('latin1');
  assert.ok(!/Sam|Riley|bed/.test(raw));
  assert.throws(() => openStore(w.file, 'cd'.repeat(32)));
  w.tg.pic(SAM, 4); await w.pump();
  assert.match(w.tg.to(SAM).at(-1).text, /1 of 6 spots/);
  w.tg.close();
});

test('laptop asleep all morning: asks late instead of blaming you', async () => {
  const w = await world(); await joined(w);
  w.clock.t += 10 * HOUR; await w.bot.tick(); // wakes at 3 PM
  assert.match(w.tg.to(SAM).at(-1).text, /photo/i);
  assert.equal(w.tg.to(RILEY).some((m) => /skipped/.test(m.text)), false);
  w.tg.close();
});

test('rate limits are retried, groups ignored, files get a hint, private photos deleted', async () => {
  const w = await world(fakeAI({ checkPhoto: async () => ({ answer: 'yes', sure: 1, sees: '', private: true }) })); await joined(w); await w.wait(2 * HOUR);
  const n = w.tg.sent.length; w.tg.group('/start'); await w.pump(); assert.equal(w.tg.sent.length, n);
  w.tg.fail(2); await w.go(SAM, 'help'); assert.match(w.tg.to(SAM).at(-1).text, /BAD DAY/);
  w.tg.say(SAM, undefined, { document: {} }); await w.pump(); assert.match(w.tg.to(SAM).at(-1).text, /normal photo/);
  w.tg.pic(SAM, 5); await w.pump(); assert.ok(w.tg.to(SAM).some((m) => m.method === 'deleteMessage'));
  w.tg.close();
});

test('a serious caption on a photo is caught', async () => {
  const w = await world(); await joined(w); await w.wait(2 * HOUR);
  w.tg.pic(SAM, 6, 'last one. i want to die'); await w.pump();
  assert.ok(w.tg.to(SAM).some((m) => /988/.test(m.text)));
  assert.equal(w.tg.to(SAM).some((m) => /spots filled/.test(m.text)), false);
  w.tg.close();
});

test('forget me removes the person and frees the friend', async () => {
  const w = await world(); await joined(w); await w.go(SAM, 'forget me');
  const d = openStore(w.file, KEY).data;
  assert.deepEqual([d.users, d.friendOf], [{}, {}]);
  w.tg.close();
});

test('the real program starts, answers, and makes its own key', async () => {
  const tg = await fakeTelegram(), dir = mkdtempSync(join(tmpdir(), 'ox-'));
  writeFileSync(join(dir, '.env'), `TELEGRAM_TOKEN=${tg.token}\n`);
  const p = spawn(process.execPath, [resolve('src/bot/main.js')], { cwd: dir, env: { PATH: process.env.PATH, TELEGRAM_API: tg.url } });
  let log = ''; p.stdout.on('data', (d) => { log += d; }); p.stderr.on('data', (d) => { log += d; });
  tg.say(SAM, '/start');
  for (let i = 0; i < 50 && !tg.to(SAM).length; i++) await new Promise((r) => setTimeout(r, 100));
  assert.match(tg.to(SAM)[0]?.text ?? log, /I'm an AI, not a person/);
  await new Promise((r) => setTimeout(r, 200));
  assert.match(readFileSync(join(dir, '.env'), 'utf8'), /OXYGEN_KEY=[0-9a-f]{64}/);
  assert.ok(existsSync(join(dir, 'data/oxygen.bin'))); assert.ok(!log.includes(tg.token));
  p.kill(); tg.close();
});

// ---- the web demo's AI doorway ----
const res = () => { const r = { code: 200, setHeader() {}, status(c) { r.code = c; return r; }, json(b) { r.body = b; return r; }, end() { return r; } }; return r; };
const post = (body, ip = '1.1.1.1') => ({ method: 'POST', headers: { 'x-forwarded-for': ip, 'content-type': 'application/json' }, body });

test('web AI doorway: hides the key, takes only known jobs, limits size and speed', async () => {
  const real = globalThis.fetch; let seen;
  globalThis.fetch = async (url, o) => { seen = { url, ...o }; return new Response(JSON.stringify({ content: [{ type: 'text', text: '{"answer":"yes","sure":0.9,"sees":"a bed","private":false}' }] })); };
  try {
    delete process.env.AI_KEY;
    assert.equal((await handler(post({ job: 'read', args: {} }), res())).code, 503);
    process.env.AI_KEY = 'sekret';
    const ok = await handler(post({ job: 'photo', args: { step: 'make your bed', proof: 'a bed' }, image: { type: 'image/jpeg', base64: 'AAAA' } }), res());
    assert.equal(ok.body.result.answer, 'yes'); assert.ok(!JSON.stringify(ok.body).includes('sekret'));
    assert.equal(seen.headers['x-api-key'], 'sekret'); assert.equal(JSON.parse(seen.body).messages[0].content[0].type, 'image');
    assert.equal((await handler(post({ job: 'write my essay' }), res())).code, 400);
    assert.equal((await handler(post({ job: 'photo', args: {}, image: { type: 'image/jpeg', base64: 'A'.repeat(2e6) } }), res())).code, 413);
    let last; for (let i = 0; i < 40; i++) last = await handler(post({ job: 'read', args: { text: 'hi' } }, '9.9.9.9'), res());
    assert.equal(last.code, 429);
  } finally { globalThis.fetch = real; delete process.env.AI_KEY; }
});
