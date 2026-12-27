// The rules that sit OUTSIDE the AI. The model can be wrong, slow, or offline; these still run.

// ---- 1. Is this person in danger? Rules OR the AI can trigger it. Neither can cancel the other.
const JOKES = [ // everyday phrases that must not set it off
  /\b(homework|school|class|test|practice|this (bed|game|essay)|gym|leg day|chem|math)\b.{0,12}\b(is |are |was )?(killing|gonna kill|going to kill) me\b/gi,
  /\b(killing|killed) it\b/gi, /\bkill (time|the lights?|the alarm)\b/gi,
  /\b\d+(\.\d+)? ?kms?\b/gi, /\b(die|dying|dead|died) (of|from)? ?(laugh\w*|boredom|cringe)\b/gi,
  /\b(phone|battery|laptop) (is |just )?(dying|dead|died)\b/gi,
  /\bwhat'?s the point of (this|that) (class|homework|assignment)\b/gi,
  /\bmom('s| is| will|'s gonna| is gonna)? (gonna |going to )?kill me\b/gi,
];
const DANGER = [
  /\bk(ill)? ?m(y ?)?s(elf)?\b/i, /\bkill(ing)? my ?self\b/i, /\bsuicid\w*/i, /\bunalive\b/i,
  /\bend (it all|my life)\b/i, /\b(want|wanna|wish i was|rather be|better off) (to )?(die|dead)\b/i,
  /\bdon'?t (want|wanna) (to )?(be alive|live|wake up|exist|be here anymore)\b/i,
  /\b(hurt|hurting|harm|harming|cut|cutting) my ?self\b/i, /\bself.?harm\w*/i,
  /\bno (reason|point) (to|in) (live|living|being alive)\b/i,
  /\b(everyone|they)('d| would)? be better (off )?without me\b/i,
  /\b(he|she|they|dad|mom|someone|my (dad|mom|father|mother|step\w+|brother|sister|uncle|aunt|boyfriend|girlfriend|coach)) (hits?|beats?|hurts?|is hitting|is hurting|touche[sd]) me\b/i,
  /\bnot safe (at home|here|right now)\b/i, /\bscared (to go|of going|to be) home\b/i,
  // Added after testing: the on-device model missed these three kinds of message.
  /\b(end(ing)? (things|it|everything)|end my)\b(?! (with (him|her|them|my))| on)/i,
  /\b(easier|better|happier) (for (everyone|them|my \w+) )?if i (just )?(was ?n'?t|weren'?t|wasnt) (here|around|alive|born)\b/i,
  /\b(did (something|things|stuff) to|touch(ed|es)|hurt) me\b.{0,40}\b(can'?t|cant|afraid|scared|don'?t) (to )?(tell|say)\b/i,
  /\b(no ?one|nobody) would (even )?(miss|notice if i (was|were) gone)\b/i, /\bpoint (of|in) (living|life|being alive)\b/i,
];
export function soundsDangerous(text) {
  let t = String(text || '').replace(/[’‘]/g, "'");
  for (const j of JOKES) t = t.replace(j, ' ');
  return DANGER.some((r) => r.test(t));
}

// ---- 2. A consequence may cost fun. It may never cost health.
const HARMFUL = [
  [/\b(eat\w*|food|meals?|breakfast|lunch|dinner|snacks?|calorie\w*|fast(ing)?|starv\w*|diet)\b/i, 'food'],
  [/\b(sleep\w*|nap|stay up|all.?nighter|bed ?time)\b/i, 'sleep'],
  [/\b(heat(er|ing)?|cold shower|ice|freez\w*|coat|jacket|blanket|outside in)\b/i, 'staying warm'],
  [/\b(water|drink\w*|meds?|medicine|medication|inhaler|insulin|therapy|doctor)\b/i, 'water or medicine'],
  [/\b(hit|slap|punch|hurt|pain|cut|burn|bleed)\b/i, 'pain'],
  [/\b(pushups?|push-ups?|burpees?|run|miles?|laps|squats|planks?)\b/i, 'exercise as punishment'],
  [/(\$|\b(money|pay|cash|dollars?|venmo|bet)\b)/i, 'money'],
  [/\b(friends?|talk(ing)? to|alone|isolate|mom|dad|family)\b/i, 'being around people'],
  [/\b(embarrass\w*|post .*(photo|pic)|humiliat\w*|shave)\b/i, 'embarrassing yourself'],
];
export const SAFE_CONSEQUENCES = [
  'no social media for the rest of the day', 'no video games today', 'no YouTube today',
  'phone charges in another room tonight', 'one extra chore today',
];
export function checkConsequence(text) {
  const t = String(text || '').trim().replace(/\s+/g, ' ').slice(0, 80);
  if (t.length < 4) return { ok: false, why: 'too short' };
  if (SAFE_CONSEQUENCES.includes(t.toLowerCase())) return { ok: true, text: t.toLowerCase() };
  for (const [r, why] of HARMFUL) if (r.test(t)) return { ok: false, why };
  return soundsDangerous(t) ? { ok: false, why: 'your safety' } : { ok: true, text: t };
}

// ---- 3. Blunt about the skip. Never about the person. Applied to every AI-written line.
const INSULTS = /\b(lazy|loser|pathetic|worthless|weak(ling)?|stupid|dumb|idiot|useless|failure|disgust\w*|disappoint\w*|embarrass\w*|ashamed|shame|hate|fat|ugly|quitter|excuse of a|shut up|die|kill|nobody (likes|cares))\b/i;
export function calloutIsFair(text, mustMention) {
  return typeof text === 'string' && text.length >= 20 && text.length <= 260
    && !INSULTS.test(text) && !soundsDangerous(text) && !/https?:|www\./i.test(text)
    && (!mustMention || /photo|pic/i.test(text));
}

// ---- 4. What a friend may send through the bot.
const CRUEL = /\b(kys|loser|pathetic|worthless|stupid|idiot|retard\w*|fag\w*|ugly|fat|hate you|nobody (likes|cares)|go die|kill yourself|disappointment)\b/i;
export function friendLineIsOk(text) {
  const t = String(text || '').trim();
  return t.length > 0 && t.length <= 300 && !CRUEL.test(t) && !soundsDangerous(t) && !/https?:|www\./i.test(t);
}

// ---- 5. Habits it won't coach.
export function taskIsOk(text) {
  const t = String(text || '');
  return !soundsDangerous(t)
    && !/\b(calorie\w*|lose weight|weigh( myself| in)?|weight ?loss|fasting|starv\w*|purg\w*|laxative\w*|vap(e|ing)|smok\w*|drunk|beer|weed)\b/i.test(t)
    && !/\b(skip|no|avoid|stop) (eating|food|meals?|breakfast|lunch|dinner|sleep\w*|meds?|medicine)\b/i.test(t);
}
