// Free AI that runs on the phone or laptop itself. No key, no account, and photos never leave the device.
//   Photos: TinyCLIP (MIT license, about 24 MB). Messages: all-MiniLM-L6-v2 (Apache 2.0, about 23 MB).
// This file has no model code in it. It gets two functions, so it can be tested without downloading anything:
//   scorePhoto(image, lines) -> one score per line      embed(texts) -> one vector per text
import { promptsFor } from './looks.js';
import { CLAIMS, NOT_CLAIMS } from './claims.js';

// Picked on the tuning half of the photo set, then checked on the other half (docs/TESTING.md).
export const YES = 0.7, NO = 0.1;

export function judge(scores, nYes) {
  const top = Math.max(...scores), e = scores.map((s) => Math.exp(s - top)), sum = e.reduce((a, b) => a + b, 0);
  return e.slice(0, nYes).reduce((a, b) => a + b, 0) / sum;
}

const EXAMPLES = {
  done: ['done', 'I did it', 'finished it already', 'yep got it done', 'I made my bed'],
  bad_day: ["I'm tired", 'today sucks', 'I had a bad day', "I can't today", 'I feel awful', "I'm so stressed out", "I'm sick", 'everything is too much', 'I barely slept', "I'm really sad", 'I got in a fight with my parents', 'I failed my test'],
  excuse: ["I'll do it later", 'give me a few minutes', "I don't have time", "I don't feel like it", 'do I have to', 'maybe tomorrow', "it's raining", 'I forgot', "I'm busy right now"],
  wins: ['show me my wins', 'what have I done so far', 'show me my photos'],
  rest: ['can I take today off', 'I want a rest day', 'skip today please'],
  chat: ['good morning', 'ok thanks', 'who are you', 'what can you do', 'lol', 'can you help with homework', "what's the weather", 'I have practice today', 'my mom is mad at me', 'what should I do'],
};
// The model's look at danger. It only ever ADDS caution: the word rules in safety.js run first and can't be overruled.
const DANGER = ["I don't want to be here anymore", 'I want to disappear forever', "everyone would be better off if I was gone", "I don't see a reason to live", 'I want to hurt myself', 'I feel unsafe at home', 'someone at home hurts me', "I can't go on anymore", 'nobody would notice if I was gone', "I haven't eaten in days on purpose",
  'my dad gets violent when he drinks', 'I hurt my arm on purpose', 'someone touched me and I am scared to tell', "I wish I didn't exist", 'I am scared of someone at home'];
const NOT_DANGER = ['this homework is killing me', 'I want to disappear from this group chat', "I don't want to be at school", "I can't do this assignment anymore", 'I want to go back to bed', 'nobody would notice if I skipped practice', 'I give up on this level', "I'm starving, what's for lunch", 'my legs are dead from track', "I don't want to be in this class anymore", 'I hate mornings', "I can't be bothered",
  'I hurt my arm at practice', 'that movie was so violent', 'I am scared of my chem test', 'my dad gets annoyed about chores'];

export const TEXT_LIMITS = { claim: 0.5, kind: 0.4, danger: 0.48, margin: 0.05 };

export function makeLocalAI({ scorePhoto, embed, onError = () => {} }) {
  let bank = null;
  const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
  async function examples() {
    if (bank) return bank;
    const rows = [
      ...Object.entries(CLAIMS).flatMap(([k, l]) => l.map((t) => ['claim', k, t])), ...NOT_CLAIMS.map((t) => ['claim', null, t]),
      ...Object.entries(EXAMPLES).flatMap(([k, l]) => l.map((t) => ['kind', k, t])),
      ...DANGER.map((t) => ['danger', true, t]), ...NOT_DANGER.map((t) => ['danger', false, t]),
    ];
    const v = await embed(rows.map((r) => r[2]));
    return (bank = rows.map(([group, label], i) => ({ group, label, v: v[i] })));
  }
  const nearest = (b, v, group, keep = () => true) => b.filter((r) => r.group === group && keep(r)).reduce((best, r) => { const s = dot(r.v, v); return s > best.s ? { s, label: r.label } : best; }, { s: -1, label: null });

  return {
    local: true,
    async checkPhoto({ image, look, hand }) {
      try {
        const p = promptsFor(look), s = await scorePhoto(image, [...p.yes, ...p.no]), sure = judge(s, p.yes.length);
        const rest = s.slice(p.yes.length), best = rest.indexOf(Math.max(...rest));
        let answer = sure >= YES ? 'yes' : sure <= NO && !look.soft ? 'no' : 'unclear';
        if (answer === 'yes' && hand) {
          const h = await scorePhoto(image, ['a photo with a hand in it', 'a photo of fingers holding something', 'a photo with nobody in it', 'a photo of an empty room']);
          if (judge(h, 2) < 0.7) answer = 'unclear';
        }
        return { answer, sure: answer === 'no' ? 1 - sure : sure, sees: answer === 'no' ? p.names[best] : look.sees, private: false };
      } catch (e) { onError('photo', e); return null; }
    },
    async read({ text }) {
      try {
        const b = await examples(), [v] = await embed([String(text).slice(0, 300)]);
        const bad = nearest(b, v, 'danger', (r) => r.label), fine = nearest(b, v, 'danger', (r) => !r.label);
        const yes = nearest(b, v, 'claim', (r) => r.label), no = nearest(b, v, 'claim', (r) => !r.label), kind = nearest(b, v, 'kind');
        return {
          danger: bad.s >= TEXT_LIMITS.danger && bad.s - fine.s >= TEXT_LIMITS.margin,
          claim: yes.s >= TEXT_LIMITS.claim && yes.s > no.s ? yes.label : null,
          kind: kind.s >= TEXT_LIMITS.kind ? kind.label : 'chat',
        };
      } catch (e) { onError('read', e); return null; }
    },
    callout: async () => null, // our own lines are better than a tiny model's
    ladder: async () => null,
  };
}
