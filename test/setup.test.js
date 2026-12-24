import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawn } from 'node:child_process';
import { fakeTelegram } from './fake-telegram.js';
test('first-run setup: refuses junk and bad tokens, saves a good one, never prints it', async () => {
  const good = `12345678:${'A'.repeat(35)}`, tg = await fakeTelegram({ token: good }), dir = mkdtempSync(join(tmpdir(), 'ox-'));
  const run = (input) => new Promise((done) => { const p = spawn(process.execPath, [resolve('scripts/setup.js')], { cwd: dir, env: { PATH: process.env.PATH, TELEGRAM_API: tg.url } }); let out = ''; p.stdout.on('data', (d) => { out += d; }); p.on('close', (code) => done({ code, out })); p.stdin.end(input); });
  const bad = await run(`hello\n12345678:${'B'.repeat(35)}\n`);
  assert.equal(bad.code, 1); assert.match(bad.out, /doesn't look like[\s\S]*token is wrong/); assert.equal(existsSync(join(dir, '.env')), false);
  const ok = await run(`Use this token to access the HTTP API: ${good}\n`);
  assert.equal(ok.code, 0); assert.match(ok.out, /@oxygen_test_bot/); assert.ok(!ok.out.includes(good));
  assert.match(readFileSync(join(dir, '.env'), 'utf8'), new RegExp(`TELEGRAM_TOKEN=${good}\\nTIMEZONE=`));
  assert.equal((await run('')).code, 0, 'does not ask twice'); tg.close();
});
