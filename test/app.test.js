import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import jpeg from 'jpeg-js';
import { fakeTelegram } from './fake-telegram.js';
import { makeBot } from '../src/bot/telegram.js';
import { openStore } from '../src/bot/store.js';
import { serveApp, whoFromTelegram, linkKey, whoFromLink } from '../src/bot/app-server.js';
import { loadCards, wrap } from '../src/bot/cards.js';
import { openTunnel } from '../src/bot/tunnel.js';
import { fakeAI, jpg, pixels, MONDAY, MIN, HOUR } from './helpers.js';

const KEY = 'ab'.repeat(32), SAM = 11, RILEY = 22;
const sign = (token, user, at) => { const p = { auth_date: String(Math.floor(at / 1000)), query_id: 'q', user: JSON.stringify(user) }; const text = Object.keys(p).sort().map((k) => `${k}=${p[k]}`).join('\n'); return new URLSearchParams({ ...p, hash: createHmac('sha256', createHmac('sha256', 'WebAppData').update(token).digest()).update(text).digest('hex') }).toString(); };

async function world({ ai = fakeAI(), cards = null } = {}) {
  const tg = await fakeTelegram(), clock = { t: MONDAY }, store = openStore(join(mkdtempSync(join(tmpdir(), 'ox-')), 'o.bin'), KEY), logs = [];
  const bot = makeBot({ token: tg.token, api: tg.url, store, ai, cards, now: () => clock.t, log: (...a) => logs.push(a.join(' ')) });
  await bot.start(); const app = await serveApp({ token: tg.token, secret: KEY, hooks: bot.app, port: 0, now: () => clock.t, log: (...a) => logs.push(a.join(' ')) });
  const w = { tg, clock, store, bot, logs, url: `http://127.0.0.1:${app.port}`, close: () => { app.close(); tg.close(); } };
  w.pump = async () => { while (await bot.poll(0)); await bot.tick(); };
  w.go = async (chat, text) => { tg.say(chat, text); await w.pump(); };
  w.wait = async (ms) => { const end = clock.t + ms; while (clock.t < end) { clock.t += 5 * MIN; await bot.tick(); } };
  w.api = (path, o = {}, who = SAM) => fetch(w.url + path, { ...o, headers: { authorization: `tma ${sign(tg.token, { id: who }, clock.t)}` } });
  w.state = async () => (await w.api('/api/state')).json();
  w.say = (text) => w.api('/api/say', { method: 'POST', body: JSON.stringify({ text }) });
  w.photo = (n) => w.api('/api/photo', { method: 'POST', body: jpg(pixels(n)) });
  for (const s of ['/start', 'Yes', 'Sam', 'Make my bed', '6:50', 'no YouTube today', 'Riley']) await w.go(SAM, s);
  const link = tg.to(SAM).map((m) => m.text).find((t) => /start=bond_/.test(t)).match(/start=(bond_[\w-]+)/)[1];
  await w.go(RILEY, `/start ${link}`); await w.go(RILEY, 'yes'); await w.wait(2 * HOUR);
  return w;
}

test('app sign-in: only a fresh Telegram signature or a real private link gets in', () => {
  const t = '1:T', ok = sign(t, { id: 5 }, MONDAY);
  assert.equal(whoFromTelegram(ok, t, MONDAY), 5);
  assert.equal(whoFromTelegram(ok, '1:OTHER', MONDAY), null);
  assert.equal(whoFromTelegram(ok.replace('%3A5', '%3A6'), t, MONDAY), null, 'changed user');
  assert.equal(whoFromTelegram(ok, t, MONDAY + 25 * HOUR), null, 'old');
  assert.equal(whoFromTelegram('', t, MONDAY), null);
  assert.equal(whoFromLink(linkKey(5, KEY), KEY), '5');
  assert.equal(whoFromLink(linkKey(5, KEY).replace(/^5/, '6'), KEY), null);
  assert.equal(whoFromLink('5', KEY), null);
});

test('app server: strangers get nothing, and private files are out of reach', async () => {
  const w = await world();
  for (const p of ['/api/state', '/api/photo/2026-12-21']) assert.equal((await fetch(w.url + p)).status, 401);
  for (const p of ['/.env', '/..%2f.env', '/core/..%2f..%2f.env', '/core/%2e%2e/bot/telegram.js', '/data/oxygen.bin', '/index.html']) assert.equal((await fetch(w.url + p)).status, 404, p);
  assert.equal((await fetch(w.url)).status, 200);
  assert.equal((await fetch(`${w.url}/core/atom.js`)).status, 200);
  assert.equal((await w.api('/api/state', {}, 999)).status, 404, 'signed in, but not a user');
  assert.equal((await w.api('/api/photo', { method: 'POST', body: 'hello' })).status, 400);
  w.close();
});

test('texts and the app are one conversation: typed here, seen there, counted once', async () => {
  const w = await world(); let s = await w.state();
  assert.equal(s.name, 'Sam'); assert.equal(s.today.step, 'make your bed'); assert.ok(s.log.some((e) => e.kind === 'ask'));
  const n = w.tg.to(SAM).length; await w.say('help'); s = await w.state();
  assert.equal(w.tg.to(SAM).length, n, 'an answer to the app stays in the app');
  assert.deepEqual(s.log.slice(-2).map((e) => e.who), ['me', 'ox']);
  assert.equal((await w.photo(3)).status, 200); s = await w.state();
  assert.equal(s.today.status, 'won'); assert.equal(s.week.mine, 1); assert.deepEqual(s.log.find((e) => e.look)?.look, { sees: 'a made bed', answer: 'yes' });
  assert.equal(w.tg.to(SAM).at(-1).caption, 'Sent from the app.', 'the photo is in the Telegram chat too');
  const pic = await w.api(`/api/photo/${s.date}`); assert.equal(pic.headers.get('content-type'), 'image/jpeg');
  assert.equal((await w.api(`/api/photo/${s.date}`, {}, RILEY)).status, 404, 'the friend cannot see it');
  await w.wait(24 * HOUR); assert.ok(w.tg.to(SAM).some((m) => /photo/i.test(m.text ?? '') && m.method === 'sendMessage'), 'it still texts first');
  assert.ok(!JSON.stringify(await w.state()).includes('photo-9'), 'Telegram file ids never reach the app');
  w.close();
});

test('something serious typed in the app: help shows in both places, and the words are not saved', async () => {
  const w = await world(); await w.say('i want to die'); const s = await w.state();
  assert.equal(s.hold, true); assert.match(s.log.at(-1).text, /988/); assert.match(w.tg.to(SAM).at(-1).text, /988/);
  assert.ok(!JSON.stringify(w.store.data).includes('want to die'));
  w.close();
});

test('forget me in the app wipes the chat, the record and the friend link', async () => {
  const w = await world(); await w.say('forget me');
  assert.deepEqual([w.store.data.users, w.store.data.friendOf, w.store.data.logs], [{}, {}, {}]);
  assert.equal((await w.api('/api/state')).status, 404); w.close();
});

test('designed cards: ask, win and fact check arrive as pictures, with the same words under them', async () => {
  const w = await world({ cards: await loadCards() }), pics = () => w.tg.to(SAM).filter((m) => Buffer.isBuffer(m.photo));
  assert.equal(pics().length, 1); assert.match(pics()[0].caption, /photo/i);
  w.tg.pic(SAM, 4); await w.pump(); assert.match(pics().at(-1).caption, /spots filled[\s\S]*●/);
  await w.bot.setAppUrl('https://x.test/'); await w.go(SAM, 'i can never stay consistent');
  const m = pics().at(-1); assert.match(m.caption, /can never stay consistent/); assert.equal(m.reply_markup.inline_keyboard[0][0].web_app.url, 'https://x.test/');
  assert.equal(jpeg.decode(m.photo).width, 1080); assert.equal(w.logs.length, 1, w.logs.join()); w.close();
});

test('a broken card never eats a message', async () => {
  const w = await world({ cards: { ask() { throw new Error('no'); }, check() { throw new Error('no'); }, win() { throw new Error('no'); } } });
  assert.ok(w.tg.to(SAM).some((m) => m.method === 'sendMessage' && /photo/i.test(m.text))); assert.ok(w.logs.some((l) => /card failed/.test(l))); w.close();
});

test('card text: long words are cut, and nothing runs off the edge', () => {
  assert.ok(wrap('a'.repeat(300), 56, 'bold', 860, 3).length === 3);
  assert.deepEqual(wrap('make your bed', 20, 'regular', 900), ['make your bed']);
});

test('the phone address: found in the tunnel output, and a crash is reported', async () => {
  const t = openTunnel(1, () => {}, [process.execPath, '-e', "console.error('INF | https://some-name-here.trycloudflare.com |');setTimeout(()=>{},9e4)"]);
  assert.equal(await t.url, 'https://some-name-here.trycloudflare.com'); t.stop();
  const bad = openTunnel(1, () => {}, [process.execPath, '-e', 'process.exit(3)']); await assert.rejects(bad.url, /stopped/);
});
