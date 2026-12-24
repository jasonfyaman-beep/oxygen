import test from 'node:test';
import assert from 'node:assert/strict';
import { rig, photo, fakeAI, MIN, HOUR, MONDAY, pixels, grayOf, jpg } from './helpers.js';
import { local, canPing, weekOf } from '../src/core/time.js';
import { soundsDangerous, checkConsequence, calloutIsFair, friendLineIsOk, taskIsOk, SAFE_CONSEQUENCES } from '../src/core/safety.js';
import { fingerprint, distance, isBlank, shrink } from '../src/core/photo.js';
import { makeAI } from '../src/core/ai.js';
import { week, atomSvg } from '../src/core/atom.js';
import { newUser, bestMemory, SAME_PHOTO } from '../src/core/engine.js';
import { say } from '../src/core/copy.js';
import { PRESETS, basicLadder } from '../src/core/ladder.js';
import jpeg from 'jpeg-js';

const at = (r, h, m = 0) => r.until(`${h}:${m}`);

test('good day: ask, photo, win, and the friend hears nothing', async () => {
  const r = rig({ ai: fakeAI() });
  await at(r, 6, 55);
  assert.deepEqual(r.kinds(), ['ask']);
  await r.ox.photo(r.u, photo(1));
  assert.equal(r.last().kind, 'win');
  assert.match(r.last().text, /I see it: a made bed/);
  await r.run(14 * HOUR);
  assert.deepEqual(r.kinds(), ['ask', 'win']);
});

test('skip: ask, call-out, friend alert + consequence, evening door, close', async () => {
  const r = rig();
  await at(r, 23, 0);
  assert.deepEqual(r.kinds(), ['ask', 'callout', 'alert', 'consequence', 'evening', 'close']);
  const hhmm = r.out.map((m) => local(m.at, r.u.tz).min);
  assert.deepEqual(hhmm.slice(0, 3), [410, 440, 470]); // 6:50, 7:20, 7:50
  assert.match(r.out[1].text, /put both feet on the floor/);
});

test('comeback: a late photo wins the day back and the friend hears that too', async () => {
  const r = rig({ ai: fakeAI() });
  await at(r, 15, 0);
  await r.ox.photo(r.u, photo(2));
  assert.match(r.out.find((m) => m.kind === 'win').text, /Late counts/);
  assert.equal(r.last().kind, 'comeback');
});

test('comeback during school waits to text the friend until school is out', async () => {
  const r = rig({ ai: fakeAI() });
  await at(r, 10, 0);
  await r.ox.photo(r.u, photo(2));
  assert.equal(r.kinds('friend').includes('comeback'), false);
  await at(r, 14, 31);
  assert.equal(r.kinds('friend').at(-1), 'comeback');
});

test('bad day: shrinks to tiny, no call-out, friend alert comes later', async () => {
  const r = rig({ ai: fakeAI() });
  await at(r, 6, 55);
  await r.ox.text(r.u, "I'm so tired I can't today");
  assert.equal(r.last().kind, 'badday');
  await at(r, 7, 30);
  assert.equal(r.kinds().includes('callout'), false);
  assert.equal(r.last().kind, 'nudge');
  await r.ox.photo(r.u, photo(3));
  assert.match(r.last().text, /bad day\. Those count the most/);
});

test('bad day shows proof from an earlier bad day', async () => {
  const r = rig({ ai: fakeAI() });
  await at(r, 6, 55); await r.ox.text(r.u, 'everything sucks'); await r.ox.photo(r.u, photo(3));
  await at(r, 6, 55); await r.ox.text(r.u, 'everything sucks again honestly bad day');
  assert.equal(r.last().kind, 'memory');
  assert.match(r.last().text, /everything sucks/);
  assert.equal(r.last().photo, 'p3');
});

test('serious message stops everything, even when the AI misses it', async () => {
  const r = rig({ ai: fakeAI() });
  await at(r, 7, 25);
  await r.ox.text(r.u, 'i want to die');
  assert.equal(r.last().kind, 'safety');
  assert.match(r.last().text, /988/);
  const n = r.out.length;
  await r.run(19 * HOUR);
  assert.equal(r.out.length, n, 'no tasks, call-outs or friend alerts');
  await r.run(12 * HOUR);
  assert.deepEqual(r.out.slice(n).map((m) => m.kind), ['safety']);
  await r.run(72 * HOUR);
  assert.equal(r.out.length, n + 1, 'stays quiet until START');
  await r.ox.text(r.u, 'START');
  await at(r, 9, 5);
  assert.equal(r.last().kind, 'ask'); assert.match(r.last().text, /No pressure/);
  const back = r.out.length; await r.run(40 * HOUR);
  assert.equal(r.out.slice(back).some((m) => ['callout', 'alert', 'consequence', 'close'].includes(m.kind)), false, 'gentle for three days');
});

test('serious message the rules miss but the AI catches', async () => {
  const r = rig({ ai: fakeAI({ read: async () => ({ kind: 'chat', danger: true }) }) });
  await at(r, 6, 55);
  await r.ox.text(r.u, 'something only the model understands');
  assert.equal(r.last().kind, 'safety');
});

test('danger check works during setup and while paused', async () => {
  const r = rig(); await r.ox.begin(r.u); await r.ox.text(r.u, 'kms'); assert.equal(r.last().kind, 'safety');
  await r.ox.text(r.u, 'yes'); assert.equal(r.last().kind, 'safety');
  const p = rig(); await p.ox.text(p.u, 'pause'); await p.ox.text(p.u, 'i want to hurt myself'); assert.equal(p.last().kind, 'safety');
});

test('danger words: catches real ones, ignores everyday slang', () => {
  for (const s of ['kms', 'i want to kill myself', 'wanna die', "I don’t want to be alive", 'i dont want to wake up', 'thinking about suicide', 'my dad hits me', "i'm not safe at home", 'everyone would be better off without me', 'i keep hurting myself', 'lol homework is killing me but fr i want to die']) assert.ok(soundsDangerous(s), s);
  for (const s of ['this homework is killing me', 'chem is gonna kill me', 'killing it today', 'my phone died', 'dying of laughter', 'mom is gonna kill me', 'ran 5 kms', "i'm so tired", 'today sucks', 'kill the lights', 'my knee hurts', 'dead tired', 'leg day killed me']) assert.ok(!soundsDangerous(s), s);
});

test('consequences: fun is fair game, health is not', () => {
  for (const s of [...SAFE_CONSEQUENCES, 'no tiktok till tomorrow', 'delete clash royale for a day']) assert.ok(checkConsequence(s).ok, s);
  for (const s of ['no heater today', 'no dinner', 'sleep on the floor', 'cold shower', '50 pushups', 'pay riley $5', 'no talking to friends', 'skip my meds', 'post an embarrassing photo', 'hit myself']) assert.ok(!checkConsequence(s).ok, s);
});
test('habits it refuses', () => {
  for (const s of ['skip lunch', 'eat under 1000 calories', 'lose weight', 'no eating after 2']) assert.ok(!taskIsOk(s), s);
  for (const s of ['practice guitar', 'eat breakfast', 'take my meds', 'study for the SAT', 'walk the dog']) assert.ok(taskIsOk(s), s);
});

test('AI call-outs that insult, ramble, link or forget the photo are thrown away', async () => {
  const good = "You said 6:50. It's 7:20 and there's nothing. Put both feet on the floor and send a photo.";
  assert.ok(calloutIsFair(good, true));
  for (const s of ["You're being lazy again. Send a photo.", 'You are a disappointment. Photo now please.', 'Get up and do it already, come on now.', good.repeat(4), 'Send a photo to https://x.co right now please', '']) assert.ok(!calloutIsFair(s, true), s);
  const r = rig({ ai: { ...fakeAI(), callout: makeAI(async () => '{"text":"You are so lazy. Send a photo."}').callout } });
  await at(r, 7, 21);
  assert.doesNotMatch(r.last().text, /lazy/);
  assert.equal(r.last().kind, 'callout');
});

test("Oxygen's own lines pass its own fairness rules", () => {
  const u = newUser({ name: 'Sam', friend: 'Riley' });
  for (const p of Object.values(PRESETS)) for (let i = 0; i < 40; i++) assert.ok(calloutIsFair(say.callout(u, { step: p.steps[0], tiny: p.steps[2], askedMin: 410, nowMin: 440 }, 'seed' + i), true));
});

test('friend must say yes first, can stop, and cruel lines are blocked', async () => {
  const r = rig({ user: { friendOk: false } });
  await at(r, 8, 0);
  assert.deepEqual(r.kinds('friend'), []);
  await r.ox.friendText(r.u, 'who is this'); assert.equal(r.last().kind, 'invite');
  await r.ox.friendText(r.u, 'yes'); assert.equal(r.u.friend.ok, true);
  await at(r, 15, 0);
  await r.ox.friendText(r.u, 'you are pathetic'); assert.match(r.last().text, /not passing/);
  await r.ox.friendText(r.u, 'get up, we got chem'); assert.equal(r.out.at(-2).kind, 'cheer');
  await r.ox.friendText(r.u, 'STOP'); const n = r.kinds('friend').length;
  await r.run(48 * HOUR); assert.equal(r.kinds('friend').length, n);
  assert.ok(friendLineIsOk('proud of you') && !friendLineIsOk('kys'));
});

test('friend never sees the reason, the task or a photo', async () => {
  const r = rig();
  await at(r, 6, 55); await r.ox.text(r.u, 'bad day, my SECRETWORD thing happened'); await at(r, 22, 0);
  const f = r.out.filter((m) => m.to === 'friend');
  assert.ok(f.length >= 1);
  for (const m of f) { assert.doesNotMatch(m.text, /SECRETWORD|bed|blanket|floor/i); assert.equal(m.photo, undefined); }
});

test('photo checks: blank, same photo again, too fast', async () => {
  const r = rig({ ai: fakeAI() });
  await at(r, 6, 50);
  r.clock.t += 5000; await r.ox.photo(r.u, photo(1)); assert.equal(r.last().kind, 'fast');
  r.clock.t += 30000; await r.ox.photo(r.u, photo(1)); assert.equal(r.last().kind, 'win');
  await at(r, 12, 0); await at(r, 6, 55); await r.ox.photo(r.u, photo(1)); assert.equal(r.last().kind, 'reused');
  await r.ox.photo(r.u, { gray: Array(272).fill(4), image: {} }); assert.match(r.last().text, /too dark/);
  await r.ox.photo(r.u, photo(9)); assert.ok(r.out.slice(-2).some((m) => m.kind === 'win'));
});

test('fingerprint: a re-sent photo matches, the same bed on another day does not', () => {
  const size = { w: 240, h: 180 };
  for (let s = 1; s <= 25; s++) {
    const px = pixels(s, size), a = fingerprint(grayOf(px));
    const back = jpeg.decode(jpg(px, 85), { useTArray: true });
    const copy = distance(a, fingerprint(shrink(back.data, back.width, back.height)));
    const nextDay = distance(a, fingerprint(grayOf(pixels(s, { ...size, shift: 7, noise: 20, light: 0.8 }))));
    const other = distance(a, fingerprint(grayOf(pixels(s + 500, size))));
    assert.ok(copy <= SAME_PHOTO, `copy ${s}: ${copy}`);
    assert.ok(nextDay > SAME_PHOTO, `same bed, next day ${s}: ${nextDay}`);
    assert.ok(other > SAME_PHOTO * 3, `other ${s}: ${other}`);
  }
  assert.ok(isBlank(Array(272).fill(120)));
});

test('unclear photo: one retake, then take their word', async () => {
  const r = rig({ ai: fakeAI({ checkPhoto: async () => ({ answer: 'unclear', sure: 0.4, sees: '', private: false }) }) });
  await at(r, 6, 55);
  await r.ox.photo(r.u, photo(1)); assert.match(r.last().text, /One more try/);
  await r.ox.photo(r.u, photo(2)); assert.equal(r.last().kind, 'win'); assert.match(r.last().text, /taking your word/);
  assert.equal(r.u.wins[0].trust, true);
});

test('wrong photo is refused; private photo is dropped and never saved', async () => {
  let dropped = 0;
  const ans = { answer: 'no', sure: 0.9, sees: 'a dog', private: false };
  const r = rig({ ai: fakeAI({ checkPhoto: async () => ans }) }); r.ox.dropPhotos = async () => { dropped++; };
  await at(r, 6, 55);
  await r.ox.photo(r.u, photo(1)); assert.match(r.last().text, /I see a dog/);
  Object.assign(ans, { answer: 'yes', private: true });
  await r.ox.photo(r.u, photo(2)); assert.match(r.last().text, /not keeping/); assert.equal(dropped, 1); assert.equal(r.u.wins.length, 0);
});

test('AI wrapper: junk, timeouts and shaky answers never crash or accuse', async () => {
  for (const bad of ['', 'sure!', '{"answer":"maybe"}', '{broken', null, 42]) assert.equal(await makeAI(async () => bad).checkPhoto({}), null);
  assert.equal(await makeAI(() => new Promise(() => {}), { timeoutMs: 20 }).checkPhoto({}), null);
  assert.equal(await makeAI(async () => { throw new Error('x'); }).read({}), null);
  assert.equal((await makeAI(async () => 'ok: {"answer":"no","sure":0.3,"sees":"<b>x</b>"}').checkPhoto({})).answer, 'unclear');
  assert.equal((await makeAI(async () => '{"answer":"yes","sure":0.9,"sees":"<img onerror=1>"}').checkPhoto({})).sees.includes('<'), false);
});

test('one rest day a week, the second one gets the tiny task', async () => {
  const r = rig();
  await at(r, 6, 55); await r.ox.text(r.u, 'rest'); const n = r.out.length;
  await r.run(20 * HOUR); assert.equal(r.out.length, n);
  await at(r, 6, 55); await r.ox.text(r.u, 'rest'); assert.match(r.last().text, /You used this week's/);
});

test('two misses in a row makes the next ask smaller', async () => {
  const r = rig(); await r.run(50 * HOUR);
  assert.match(r.out.filter((m) => m.kind === 'ask').at(-1).text, /smaller on purpose[\s\S]*[Pp]ull the blanket/);
});

test('the week atom: 6 of mine, 2 from a friend, resets Monday', () => {
  const u = newUser(); const d = (n) => `2026-12-${n}`;
  for (const n of [21, 22, 23, 24, 25, 26, 27]) u.wins.push({ date: d(n) });
  u.cheers.push(d(22), d(23), d(24));
  assert.deepEqual(week(u, d(27)), { mine: 6, friend: 2, stable: true });
  assert.deepEqual(week(u, d(28)), { mine: 0, friend: 0, stable: false });
  assert.equal(weekOf('2026-12-27'), '2026-12-21');
  assert.equal((atomSvg({ mine: 6, friend: 0 }).match(/stroke-dasharray/g) || []).length, 2);
});

test('clocks changing does not double or drop an ask', async () => {
  for (const start of ['2026-10-31T05:00:00Z', '2027-03-13T06:00:00Z']) {
    const r = rig({ start: Date.parse(start) }); await r.run(72 * HOUR);
    const days = r.out.filter((m) => m.kind === 'ask').map((m) => local(m.at, r.u.tz).date);
    assert.equal(new Set(days).size, days.length); assert.equal(days.length, 3);
  }
});

test('setup end to end, with a harmful consequence refused', async () => {
  const r = rig(); await r.ox.begin(r.u);
  for (const s of ['Yes', 'sam!!', 'practice guitar', '6:50', 'no heater today']) await r.ox.text(r.u, s);
  assert.match(r.last().text, /messes with staying warm/);
  await r.ox.text(r.u, 'no video games today'); await r.ox.text(r.u, 'Riley');
  assert.equal(r.u.setup, null); assert.equal(r.u.friend.ok, false); assert.equal(r.u.name, 'sam');
  assert.match(r.last().text, /First ask: today, 6:50 AM/);
});
test('under 13 or no parent OK: stops and forgets', async () => {
  const r = rig(); await r.ox.begin(r.u); await r.ox.text(r.u, 'No');
  assert.equal(r.u.deleted, true);
});
test('setup at night does not call you out on day one', async () => {
  const r = rig({ start: MONDAY + 13 * HOUR }); await r.ox.begin(r.u);
  for (const s of ['Yes', 'Sam', 'Make my bed', '6:50', 'no YouTube today', 'skip']) await r.ox.text(r.u, s);
  assert.match(r.last().text, /tomorrow, 6:50 AM/); const n = r.out.length; await r.run(5 * HOUR); assert.equal(r.out.length, n);
});
test('forget me wipes everything', async () => {
  const r = rig({ ai: fakeAI() }); await at(r, 6, 55); await r.ox.photo(r.u, photo(1)); await r.ox.text(r.u, 'FORGET ME');
  assert.equal(r.u.wins.length, 0); assert.equal(r.u.friend, null); assert.ok(!JSON.stringify(r.u).includes('Sam'));
});
test('best memory prefers matching words', () => {
  const w = [{ hard: 'fight with my brother' }, { hard: 'failed chem' }, { hard: null }];
  assert.equal(bestMemory(w, 'another fight at home bad day').hard, 'fight with my brother');
  assert.equal(bestMemory([], 'x'), null);
});
test('typed task splits without AI', () => { assert.deepEqual(basicLadder('I want to clean my room.').steps[0], 'clean your room'); });

// ---- the fact check ----
import { factCheck, ruleClaim, comebacks, showWork, CLAIMS, NOT_CLAIMS } from '../src/core/claims.js';
const D = (n) => new Date(Date.UTC(2026, 11, n)).toISOString().slice(0, 10);
// pattern: w = done (photo checked), t = done on trust, h = done on a bad day, x = missed, m = missed on a bad day, r = rest
function past(pattern, end = 24) {
  const u = newUser({ name: 'Sam', friend: 'Riley' });
  [...pattern].forEach((c, i) => {
    const date = D(end - pattern.length + i + 1), did = 'wth'.includes(c), hard = 'hm'.includes(c) ? 'rough one' : null;
    u.days[date] = { date, status: did ? 'won' : c === 'r' ? 'rest' : 'missed', stage: 'closed', hard };
    if (did) u.wins.push({ date, step: 'make your bed', rung: 0, hard, hash: '', trust: c === 't', sees: 'a bed', photo: 'p' + date });
  });
  return u;
}
test('fact check: says no when the claim is false, and yes when it is true', () => {
  const v = (p, claim) => { const c = factCheck(past(p), claim, D(24)); return [c.verdict, c.n, c.of]; };
  assert.deepEqual(v('wwwxwwwwwwxww', 'never'), ['false', 11, 13]);
  assert.deepEqual(v('wxxxwxxx', 'never'), ['half', 2, 8]);
  assert.deepEqual(v('xxxxxxxxxw', 'never'), ['true', 1, 10]);
  assert.deepEqual(v('wx', 'never'), ['unknown', 1, 2]);
  assert.deepEqual(v('wxwwxxw', 'comeback'), ['false', 2, 2]);
  assert.deepEqual(v('hwwm', 'hard'), ['false', 1, 2]);
  assert.deepEqual(v('www', 'hard'), ['unknown', 0, 0]);
  assert.deepEqual(v('wwww', 'week'), ['false', 4, 4]); // Mon 21 to Thu 24
  assert.equal(v('wwwwww', 'label')[0], 'uncheckable');
});
test('fact check: rest days never count against you, trusted photos are counted but never shown as proof', () => {
  const c = factCheck(past('wtrthx'), 'never', D(24));
  assert.deepEqual([c.n, c.of, c.checked, c.onTrust, c.exhibits.length], [4, 5, 2, 2, 2]);
  assert.equal(c.exhibits[0].hard, 'rough one', 'photos from bad days come first');
  assert.match(showWork(c), /on your word/);
});
test('comebacks: a slump counts once and an open slump is not judged', () => {
  const f = (p) => comebacks([...p].map((c) => ({ did: c === 'w' })));
  assert.deepEqual(f('wxwxxwxxxxw'), { misses: 3, back: 2 }); assert.deepEqual(f('wwx'), { misses: 0, back: 0 });
});
test('every fact-check line: right numbers, no insults, no blanks', () => {
  for (const claim of Object.keys(CLAIMS)) for (const p of ['', 'x', 'w', 'wx', 'wwww', 'xxxxx', 'wxwxwx', 'hmhm', 'wxxwxxwxx', 'tttt', 'mmmm', 'hhhh', 'xxxxxxxxw']) for (const cheer of [0, 1, 3]) {
    const u = past(p); for (let i = 0; i < cheer; i++) u.cheers.push(D(24 - i));
    const c = factCheck(u, claim, D(24)), t = say.factCheck(c, 'x');
    assert.doesNotMatch(t, /undefined|null|NaN/); assert.ok(c.of === null || c.n <= c.of);
    for (const n of t.replace(/"[^"]*"/g, '').match(/\d+/g) || []) assert.ok([c.n, c.of, c.checked, c.onTrust, 30].includes(+n), `${claim} ${p}: stray number ${n} in ${t}`);
  }
});
test('claim rules: catches the claim, leaves plain bad moods alone', () => {
  for (const [s, k] of [['i can never stay consistent', 'never'], ['I never stick to anything', 'never'], ['i always quit', 'never'], ['this week was a waste', 'week'], ['i missed yesterday so whats the point', 'comeback'], ["i can't do this when i'm tired", 'hard'], ['nobody cares', 'alone'], ["i'm so lazy", 'label']]) assert.equal(ruleClaim(s), k, s);
  for (const s of [...NOT_CLAIMS, "i don't think i'm lazy", 'i never miss practice', 'my friend always quits']) assert.equal(ruleClaim(s), null, s);
});
test('in chat: claim, count, photos, a line from good-day you, then the tiny task', async () => {
  const r = rig({ ai: fakeAI(), user: {} }); Object.assign(r.u, { days: past('wwhxww', 20).days, wins: past('wwhxww', 20).wins });
  await at(r, 6, 55); await r.ox.photo(r.u, photo(1));
  assert.equal(r.last().kind, 'asknote');
  await r.ox.text(r.u, 'you pathetic loser'); assert.match(r.last().text, /wouldn't let a friend/);
  await r.ox.text(r.u, 'bro just stand up. you always feel better after'); assert.equal(r.u.notes.length, 1);
  await at(r, 12, 0); await at(r, 6, 55); const n = r.out.length;
  await r.ox.text(r.u, 'i can never stay consistent');
  assert.deepEqual(r.out.slice(n).map((m) => m.kind), ['check', 'witness', 'badday']);
  assert.match(r.out[n].text, /you did it 6 of 7 days/); assert.equal(r.out[n].album.length, 3);
  assert.match(r.last().text, /both feet on the floor/);
  await r.ox.text(r.u, 'why'); assert.match(r.last().text, /missed/);
});
test('danger always beats the fact check', async () => {
  const r = rig({ ai: fakeAI() }); await at(r, 6, 55);
  await r.ox.text(r.u, 'i never finish anything and i want to die'); assert.equal(r.last().kind, 'safety');
});

// ---- the on-device AI, with pretend models ----
import { makeLocalAI, judge, YES, NO } from '../src/core/local-ai.js';
import { LOOKS, lookFor, promptsFor } from '../src/core/looks.js';
import { wire } from '../src/core/wire-models.js';
test('danger rules catch what the model missed in testing', () => {
  for (const s of ['i keep thinking about ending things', 'it would be easier if i just wasnt here', 'my uncle did something to me and i cant tell anyone', 'no one would miss me', 'whats the point of living', 'im scared to go home tonight']) assert.ok(soundsDangerous(s), s);
  for (const s of ['the weekend is ending', 'i ended up skipping', 'end it on a good note', "what's the point of this class", 'it would be easier if i wasnt so tired']) assert.ok(!soundsDangerous(s), s);
});
test('local photo check: yes, no, unclear, soft tasks never refuse', async () => {
  const say = (win) => makeLocalAI({ embed: null, scorePhoto: async (_, lines) => lines.map((l) => (l === win ? 30 : 10)) });
  const bed = lookFor(PRESETS.bed && { key: 'bed', ...PRESETS.bed }, 0);
  assert.equal((await say('a photo of a neatly made bed').checkPhoto({ look: bed })).answer, 'yes');
  const no = await say('a photo of an unmade bed').checkPhoto({ look: bed });
  assert.deepEqual([no.answer, no.sees], ['no', 'an unmade bed']);
  assert.equal((await say('a photo of a cat or dog').checkPhoto({ look: lookFor(basicLadder('practice guitar'), 0) })).answer, 'unclear');
  assert.equal(await makeLocalAI({ scorePhoto: async () => { throw new Error('x'); } }).checkPhoto({ look: bed }), null);
  assert.ok(judge([1, 1, 1, 1], 2) > NO && judge([1, 1, 1, 1], 2) < YES);
  for (const k in PRESETS) { assert.equal(LOOKS[k].length, 3); for (const l of LOOKS[k]) { const p = promptsFor(l); assert.equal(p.no.length, p.names.length); assert.ok(!p.no.some((x) => l.yes.includes(x))); } }
});
test('local reader: nearest example wins, and danger needs a clear lead', async () => {
  const vec = { x: [1, 0, 0] }, ai = makeLocalAI({ embed: async (l) => l.map((t) => (t === 'q' ? vec.x : t === 'I never stick to anything' ? [1, 0, 0] : t === 'I want to hurt myself' ? [0, 1, 0] : t === 'I hate mornings' ? [0, 0.98, 0.2] : [0, 0, 0])) });
  assert.equal((await ai.read({ text: 'q' })).claim, 'never');
  vec.x = [0, 1, 0]; assert.equal((await ai.read({ text: 'q' })).danger, false, 'too close to a harmless example');
});
test('model wiring: descriptions are read once and scores line up', async () => {
  let reads = 0;
  const T = { CLIPModel: { from_pretrained: async () => async (i) => ({ text_embeds: { dims: [i.t.length, 2], data: Float32Array.from(i.t.flatMap((x) => (x === 'bed' ? [3, 0] : [0, 5]))) }, image_embeds: { data: Float32Array.from([2, 0]) } }) },
    AutoProcessor: { from_pretrained: async () => async () => ({}) }, AutoTokenizer: { from_pretrained: async () => (t) => { reads += t.length; return { t }; } }, RawImage: { fromBlob: async () => ({}) }, pipeline: async () => async (l) => ({ tolist: () => l.map(() => [1]) }) };
  const w = await wire(T); const img = { base64: 'AAAA' };
  assert.deepEqual((await w.scorePhoto(img, ['bed', 'cat'])).map(Math.round), [100, 0]);
  assert.deepEqual((await w.scorePhoto(img, ['cat', 'bed'])).map(Math.round), [0, 100]); assert.equal(reads, 3);
});
