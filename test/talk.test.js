import test from 'node:test';
import assert from 'node:assert/strict';
import { say } from '../src/core/copy.js';
import { Oxygen, newUser } from '../src/core/engine.js';

test('just talking gets a real reply, never the command menu, and no reply is empty', async () => {
  const out = [], u = newUser({ name: 'Sam' }), ox = new Oxygen({ ai: null, now: () => Date.parse('2026-12-17T12:00:00Z'), keepPhoto: async () => 'x', send: async (m) => { out.push(m); } });
  for (const t of ['hey', 'how are you', 'im stressed', 'i had a fight with my mom', 'idk', 'my dog is cute', 'what is 2+2?', 'thanks', 'im so tired', 'asdf']) {
    const n = out.length; await ox.text(u, t); const m = out[n];
    assert.ok(m?.text.trim().length > 10, t); assert.ok(!/undefined|BAD DAY:/.test(m.text), `${t}: ${m.text}`);
  }
  await ox.text(u, 'help'); assert.match(out.at(-1).text, /BAD DAY/);
});
test('serious words still win over small talk', async () => {
  const out = [], u = newUser({ name: 'Sam' }), ox = new Oxygen({ ai: null, now: () => Date.parse('2026-12-17T12:00:00Z'), keepPhoto: async () => 'x', send: async (m) => { out.push(m); } });
  await ox.text(u, 'hey i want to kill myself'); assert.equal(out[0].kind, 'safety'); assert.match(out[0].text, /988/);
});
test('talking after the day is won never hands out another task', () => {
  for (const t of ['im stressed', 'tired', 'ok', 'idk', 'good', 'hey']) for (const nudge of [true, false]) assert.ok(!/both feet|make your bed/i.test(say.talk(t, { step: 'make your bed', tiny: 'put both feet on the floor', won: true, seed: t, nudge })), t);
});
