// The fact check. On a bad day people say things like "I can never stay consistent."
// 1. Work out WHICH claim they made (rules first, then the on-device model).
// 2. Plain code counts the record. The AI never supplies a number and never picks the verdict.
// 3. Photos that passed the check are the evidence. Photos taken on trust are counted but never shown as proof.
// It says so when the claim is true, too. A coach that only ever agrees with you is worthless as evidence.
import { addDays, weekOf, niceDate } from './time.js';

// Each claim, with example wordings. The model compares a message to these by meaning.
export const CLAIMS = {
  never: ["I can never stay consistent", "I never stick to anything", "I always quit everything", "I never finish what I start", "I give up on everything", "I can't keep a habit"],
  week: ["this whole week was a waste", "I did nothing this week", "I got nothing done all week", "this week was a total failure"],
  comeback: ["I missed a day so it's ruined", "once I slip I never come back", "I already messed up so what's the point", "I broke it, no reason to keep going"],
  hard: ["I can't do anything when I feel like this", "I'm useless when I'm tired", "I only do it when I'm in a good mood", "I can't do it on bad days"],
  alone: ["nobody cares if I do this", "no one even notices", "I'm doing this all alone", "nobody is rooting for me"],
  label: ["I'm so lazy", "I'm a failure", "I have no discipline", "I'm just not a disciplined person", "there's something wrong with me"],
};
export const NOT_CLAIMS = ["I'm tired", "today sucks", "I had a bad day", "I'll do it later", "I failed my test", "can you help me", "I did it", "good morning", "I don't feel like it", "my mom is mad at me", "what should I do", "I have practice today", "ok thanks", "I overslept"];

const RULES = [
  ['comeback', /\b((missed|skipped|broke|ruined|messed (it |this )?up|blew it|slipped)\b.{0,40}\b(what'?s the point|no point|why (even )?(bother|try)|over|ruined|pointless|might as well (quit|stop|give up))|(never|can'?t|don'?t) (come|get|bounce) back)\b/],
  ['week', /\b(this|whole|all) week\b.{0,30}\b(waste|wasted|nothing|failure|joke|disaster)\b|\b(did|done|got) nothing\b.{0,20}\bweek\b|\bwasted (this|the|my)( whole| entire)? week\b/],
  ['hard', /\b(can'?t|never|useless)\b.{0,30}\bwhen i('?m| am| feel)\b/],
  ['alone', /\b(nobody|no ?one)\b.{0,20}\b(cares?|notices?|believes|is rooting|supports)\b/],
  ['never', /\bi('ll| will)? (can |could )?(never|can'?t ever) (stay|be|stick|finish|keep|follow|do any|get any|change|commit)\w*|\bi (always|just always) (quit|give up|fail|stop|bail|fall off)\b|\bi (quit|give up on|fail at|can'?t stick to|can'?t finish) (everything|anything)\b|\bi can'?t (stay|be) consistent\b/],
  ['label', /\bi'?m (just |so |such |honestly |a |an |the |literally |not a |not )*(lazy|failure|loser|disappointment|undisciplined|disciplined|quitter|useless|worthless|hopeless|pathetic)\b|\bi (have|got) (no|zero) (discipline|willpower|self.?control)\b/],
];
export function ruleClaim(text) {
  const t = String(text || '').toLowerCase().replace(/[’‘]/g, "'");
  if (/\b(don'?t|didn'?t|not) think i'?m\b/.test(t)) return null;
  return RULES.find(([, r]) => r.test(t))?.[0] ?? null;
}

const LOOKBACK = 30;
// Days that Oxygen actually asked on. Rest days and safety days are never held against anyone.
export function record(user, date, from = addDays(date, -LOOKBACK)) {
  return Object.values(user.days).filter((d) => d.date >= from && d.date <= date && (d.status === 'won' || d.status === 'missed'))
    .sort((a, b) => (a.date < b.date ? -1 : 1)).map((d) => ({ date: d.date, did: d.status === 'won', win: user.wins.find((w) => w.date === d.date) ?? null }));
}
// After a miss, did they show up again within two asked days?
export function comebacks(days) {
  let misses = 0, back = 0;
  days.forEach((d, i) => {
    if (d.did || (days[i - 1] && !days[i - 1].did)) return; // count each slump once, from where it starts
    if (i === days.length - 1) return; // still open: today could be the comeback
    misses++; if (days[i + 1]?.did || days[i + 2]?.did) back++;
  });
  return { misses, back };
}

export function factCheck(user, claim, date) {
  const all = record(user, date), did = all.filter((d) => d.did);
  let n = did.length, of = all.length, pool = did, unit = 'days', scope = `the last ${LOOKBACK} days`;
  if (claim === 'week') { const w = all.filter((d) => d.date >= weekOf(date)); pool = w.filter((d) => d.did); n = pool.length; of = w.length; scope = 'this week'; }
  if (claim === 'comeback') { const c = comebacks(all); n = c.back; of = c.misses; unit = 'slips'; pool = did.filter((d) => { const i = all.indexOf(d); return all[i - 1] && !all[i - 1].did; }); }
  if (claim === 'hard') { const h = all.filter((d) => user.days[d.date].hard); pool = h.filter((d) => d.did); n = pool.length; of = h.length; unit = 'bad days'; }
  if (claim === 'alone') { const c = user.cheers.filter((x) => x >= addDays(date, -LOOKBACK)); n = c.length; of = null; unit = 'days'; pool = []; }

  const verdict = claim === 'label' ? 'uncheckable'
    : claim === 'alone' ? (n > 0 ? 'false' : 'unknown')
    : of < (claim === 'week' ? 2 : claim === 'never' ? 4 : 1) ? 'unknown'
    : n / of >= 0.5 ? 'false' : n / of >= 0.2 ? 'half' : 'true';
  const seen = pool.filter((d) => d.win && !d.win.trust);
  // Strongest evidence first: photos from other bad days, then the newest.
  const exhibits = seen.slice().sort((a, b) => (!!b.win.hard - !!a.win.hard) || (a.date < b.date ? 1 : -1)).slice(0, 3).map((d) => d.win);
  return { claim, verdict, n, of, unit, scope, checked: seen.length, onTrust: pool.length - seen.length, exhibits, days: all, date };
}

// Every number a person sees is shown again here, day by day, so they can check it.
export function showWork(c) {
  if (!c) return null;
  const rows = c.days.slice(-14).map((d) => `${niceDate(d.date)}: ${!d.did ? 'missed' : d.win?.trust ? 'done, on your word' : 'done, photo checked'}`);
  return rows.length ? rows.join('\n') : null;
}
