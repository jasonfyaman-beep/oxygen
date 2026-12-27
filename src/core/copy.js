// Every line Oxygen can say without AI. Short, plain, and about the skip, not the person.
import { clock, niceDate } from './time.js';

const cap = (s) => s[0].toUpperCase() + s.slice(1);
const pick = (list, seed) => { let h = 0; for (const c of String(seed)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return list[h % list.length]; };

export const say = {
  // ---- the four core messages ----
  ask: (u, step, seed, rung) => rung > 0
    ? `Morning. Last two days didn't happen, so today is smaller on purpose.\n\n${cap(step)}. Send me a photo.`
    : pick([
      `Morning. One thing: ${step}. Send me a photo.`,
      `You're up. ${cap(step)}, then send a photo. That's the whole job.`,
      `New day. ${cap(step)}. Photo when it's done.`,
    ], seed),

  askGentle: (tiny) => `Morning. Good to have you back. Just this today, if you can: ${tiny}. A photo would be nice. No pressure.`,

  callout: (u, { step, tiny, askedMin, nowMin }, seed) => pick([
    `I asked at ${clock(askedMin)}. It's ${clock(nowMin)}. Nothing yet.\n\nYou picked this. Nobody made you. So make it smaller: ${tiny}. Send a photo.`,
    `It's ${clock(nowMin)} and there's no photo. You said you'd ${step}.\n\nNew deal: ${tiny}. That's it. Photo.`,
    `${clock(nowMin)}. You skipped it. That's a fact, not an insult.\n\nYou can still turn it around: ${tiny}. Send me a photo.`,
  ], seed),

  nudge: (u, { tiny }) => `Still here. I'm not mad. Just the tiny one: ${tiny}. Send a photo when you can.`,

  win: (u, { sees, rung, hard, trust, wk, late }) => {
    const top = trust ? `I can't fully tell from the photo, so I'm taking your word for it.` : sees ? `I see it: ${sees}.` : `Got it.`;
    const mid = hard ? `You did that on a bad day. Those count the most.` : late ? `Late counts. You came back.` : rung === 2 ? `Tiny still counts.` : `Done. That's today handled.`;
    const left = 6 - wk.mine;
    const end = wk.mine >= 6 ? `6 of 6 spots filled this week.${wk.stable ? ' Your atom is full.' : ''}` : `${wk.mine} of 6 spots filled this week. ${left} to go.`;
    return `${top} ${mid}\n\n${end}`;
  },

  told: (u, linked) => `No photo, so today is a skip for now.${linked ? ` I told ${u.friend.name}.` : ''} The deal you made: ${u.consequence}. I can't force it. You know if you did it.\n\nThe door is still open. Send a photo any time before ${clock(21 * 60 + 30)} and I'll take it back.`,

  // ---- the friend ----
  friendInvite: (u) => `Hi, I'm Oxygen, an AI bot. ${u.name} wants you as backup.\n\nIf ${u.name} skips, I text you. If ${u.name} comes back, I text you that too. You never see photos or reasons. You can stop any time by sending STOP.\n\nWant in?`,
  friendYes: (u) => `You're in. When I text you, send ${u.name} one line. Not a lecture.`,
  friendNo: () => `All good. I won't text you.`,
  friendSkip: (u) => `${u.name} skipped today. Send one line and I'll pass it on. Not a lecture.`,
  friendBack: (u) => `${u.name} came back and did it. Say something.`,
  friendSent: (u) => `Got it. I'll pass it on to ${u.name}.`,
  friendBlocked: () => `I'm not passing that one on. Try something you'd want to hear on a bad day.`,
  friendLimit: () => `That's plenty for today. Text them yourself. It'll mean more.`,
  fromFriend: (u, t, filled) => `${u.friend.name}: "${t}"${filled ? `\n\nThat filled a friend spot on your atom.` : ''}`,
  friendJoined: (u) => `${u.friend.name} said yes. They only hear "skipped" or "came back". Never your photos, never why.`,

  // ---- replies ----
  proveIt: (step) => `Nice. Show me. ${cap(step)}, then photo.`,
  badDay: (u, { tiny }) => `OK. Bad day. Forget the full thing.\n\nJust this: ${tiny}. Send a photo and today counts.`,
  excuse: (u, { tiny }) => `Fair enough. You're allowed to have a slow day.\n\nNothing big, then. Just this: ${tiny}. Send a photo, and after that you can rest.`,
  memory: (w) => `${niceDate(w.date)}. You told me "${w.hard}". Then you did this anyway.`,
  memoryPlain: (w) => `${niceDate(w.date)}. You did this. It still counts.`,
  noWins: () => `Nothing in here yet. Your first photo starts it.`,
  notIt: (sees, step) => `I see ${sees || 'something else'}. I need: ${step}. Try again.`,
  retake: () => `I can't tell from that one. More light, or step back a bit. One more try.`,
  blank: () => `That photo is blank or too dark. Turn a light on and try again.`,
  reused: (w) => `That looks like the same photo you sent ${niceDate(w.date)}. If it's new, my bad.

One more, with your hand in the shot.`,
  fast: (s) => `That took ${s} seconds. Maybe you'd already done it.\n\nOne more photo, with your hand in the shot, so I know it's from right now.`,
  privatePhoto: () => `I'm not keeping that one. It's deleted. Send a photo of just the task, with no people in it.`,
  already: () => `Today's already counted. Go live your life.`,
  rest: () => `Rest day. No calls, no alerts. That's what the spare day is for.`,
  restUsed: (d) => `You used this week's rest day on ${niceDate(d)}. So just the tiny one today.`,
  evening: (u, { tiny }) => `Day's not over. ${cap(tiny)}, send a photo, and today goes from a skip to a comeback.`,
  close: () => `Day's closed. Tomorrow starts at zero, not at minus one.`,
  paused: () => `Paused. I won't text first. Send START when you want me back.`,
  started: (u) => `I'm back. Next ask: ${clock(u.askMin)}.`,
  // ---- just talking. Warm, short, and honest about being an AI. ----
  talk(text, { step, tiny, won, seed, nudge = true }) {
    // The task comes up once in a while, not after every line. The rest of the time it just asks.
    const next = won ? `Nothing left to do today. You already showed up.` : `When you're ready, just the small one: ${tiny}.`, or = (q) => (nudge ? next : q);
    const T = [
      [/^(hi+|hey+|hello|yo|sup|hiya|good (morning|evening|afternoon|night))\b|what'?s up|wass?up/i, [`Hey. Glad you're here.\n\nHow's today going, honestly?`, `Hey you. No rush. What kind of day is it?`]],
      [/how (are|r) (you|u)|how'?s it going|how you doing/i, [`I'm an AI, so I'm about the same every day. I'd rather hear about you.\n\nHow's today going?`]],
      [/\b(thanks?|thank you|thx|ty|appreciate)\b/i, [`Any time. You did the hard part.`]],
      [/(who|what) are you|are you (a |an )?(real|human|person|bot|ai|robot)|what (do|can) you do/i, [`I'm Oxygen. I'm an AI, not a person.\n\nI keep track of the days you showed up. So when you're being hard on yourself, you don't have to argue alone.`]],
      [/\b(sad|upset|cry|crying|cried|hurts?|heartbroken|depress\w*|lonely|miss (him|her|them|my))\b/i, [`I'm sorry. That sounds heavy, and you don't have to fix it right now.\n\nIs there someone you'd feel OK telling today? I'm an AI, so I shouldn't be the only one who knows.`]],
      [/\b(stress\w*|anxious|anxiety|overwhelm\w*|panic\w*|nervous|worried|worry|scared|too much|pressure)\b/i, [`That's a lot to carry. Let's make today smaller.\n\nOne slow breath first. ${or(`What's the biggest thing on your mind?`)}`]],
      [/\b(tired|exhausted|sleepy|no energy|burn(ed|t) out|drained)\b/i, [`That makes sense. You're allowed to be tired.\n\n${or(`Did you sleep at all, or was it one of those nights?`)}`]],
      [/\b(angry|mad|annoyed|annoying|pissed|fight|fought|argument|yelled)\b/i, [`That would throw anyone off.\n\nWant to tell me what happened? No task until you're ready.`]],
      [/^(no|nah|nope|not really|idk|i don'?t know|dunno)\b/i, [`That's OK. You don't have to know.\n\nI'm right here. ${or(`Want to just talk for a minute?`)}`]],
      [/^(yes|yeah|yep|yup|sure|ok|okay|k|fine|alright)\b/i, [`OK. We'll keep it easy.\n\n${or(`What's one thing that's been on your mind today?`)}`]],
      [/\b(good|great|happy|better|amazing|not bad|excited|proud)\b/i, [`I like hearing that. Hold on to it.\n\n${won ? next : `Want to make it count? ${cap(step)}, and send me a photo.`}`]],
      [/\b(cute|love|fun|funny|lol|haha+|lmao|won|passed|birthday|puppy|dog|cat)\b/i, [`Ha. That's a good thing to have in a day.\n\nGot another one?`, `I like that one.\n\nWhat else happened today?`]],
      [/\?\s*$/, [`Good question. I might not be the right one for that.\n\nWhat I do know is your days. Send "why" and I'll show you every one I counted.`]],
    ];
    const hit = T.find(([re]) => re.test(text));
    return pick(hit ? hit[1] : [`I hear you. Tell me more if you want.`, `That makes sense. What happened after that?`, `I'm glad you told me.\n\nHow are you feeling about it?`, `Thanks for telling me.\n\nIs today a normal day, or one of the harder ones?`, `OK. I'm with you.\n\nIf it's a hard one, just say so and I'll shrink today down to something tiny.`], seed);
  },
  help: () => `Send a photo when you're done.\nBAD DAY: makes it tiny\nREST: one day off a week\nWINS: your proof gallery\nWHY: the days I counted\nPAUSE: I go quiet\nFORGET ME: deletes everything`,
  forgot: () => `Done. I deleted your settings, wins and messages from my side. This chat is still on your phone, so delete that too if you want.`,
  badTask: () => `I won't coach that one. Pick something small that's good for you.`,
  badConsequence: (why) => `Not that one. It messes with ${why}. A consequence can cost you fun. It can't cost you health, money or people. Pick another.`,
  busy: () => `Something broke on my side, not yours. Send that again in a minute.`,

  // ---- when it sounds serious. No jokes, no tasks, no pressure. ----
  safety: () => `I'm stopping everything. No tasks, no call-outs, and nobody gets told you skipped.\n\nWhat you said sounds serious, and I'm an AI, so I'm not enough for this. Are you thinking about ending your life?\n\nIf yes, or if you're not sure, call or text 988 now. It's free and open all day and night in the US. If you're in danger right now, or someone is hurting you, call 911.\n\nI don't alert anyone for you. So please tell one adult you trust today. You can just say: "I'm not OK and I need help."`,
  safetyAgain: () => `I'm still not sending tasks. I'm glad you're talking, and you deserve a real person for this.\n\nCall or text 988 any time (US). Call 911 if you're in danger. Is there an adult near you right now?`,
  safetyPhoto: () => `You don't have to prove anything to me right now. No task today.\n\nIf things feel heavy, call or text 988 (US), or go sit near someone you trust.`,
  safetyNext: () => `Checking in. No task. I'm staying quiet until you want me back. When you do, send START.\n\n988 is still there any time, by call or text (US).`,

  // ---- the fact check: they made a claim about themselves, we check it against the record ----
  factCheck(c, quote) {
    const head = quote ? `You said "${quote}". Let's check.\n\n` : '';
    const count = `${c.n} of ${c.of} ${c.unit}`;
    const by = c.checked && c.onTrust ? ` ${c.checked} with a photo I checked, ${c.onTrust} on your word.` : c.checked ? ` Every one has a photo I checked.` : '';
    const B = {
      never: {
        false: `The record: you did it ${count}.${by}\n\nNot true.`,
        half: `The record: you did it ${count}.${by}\n\n"Never" is wrong. But that's less than half, so it's not nothing either. Both are true.`,
        true: `The record: ${count}. So right now, that's mostly true. It's a number, not a personality. Today can change it.`,
        unknown: `I've only asked you on ${c.of} ${c.of === 1 ? 'day' : 'days'}. That's not enough to call you anything. Ask me again in a week.`,
      },
      week: {
        false: `This week: ${count}.${by}\n\nNot a waste.`,
        half: `This week: ${count}.${by}\n\nNot your best week. Not a waste either.`,
        true: `This week: ${count}. Yeah, it was a rough one. It's one week.`,
        unknown: `The week just started. There's nothing to call a waste yet.`,
      },
      comeback: {
        false: `You've slipped ${c.of} ${c.of === 1 ? 'time' : 'times'}. You came back within two days ${c.n === c.of ? (c.n === 1 ? 'that time' : 'every time') : `${c.n} of them`}.\n\nSlipping isn't the end for you. The record says so.`,
        half: `You've slipped ${c.of} times and came back fast ${c.n} of them. It happens. It can happen today.`,
        true: `You've slipped ${c.of} ${c.of === 1 ? 'time' : 'times'}, and coming back has been slow. That's real. It's also the only part that matters, and it starts with one tiny thing.`,
        unknown: `I don't have a slip and a comeback on record yet. This could be the first one.`,
      },
      hard: {
        false: `Bad days on record: ${c.of}. You still did it on ${c.n}.${by}\n\nNot true.`,
        half: `Bad days on record: ${c.of}. You still did it on ${c.n}. So sometimes you can. That's enough to try the tiny one.`,
        true: `Bad days on record: ${c.of}. You did it on ${c.n}. So yes, bad days are hard for you. That's why the tiny one exists.`,
        unknown: `You haven't told me about a bad day before this one. So there's no record saying you can't.`,
      },
      alone: {
        false: `${c.n} ${c.n === 1 ? 'day' : 'days'} this month, a friend sent you a line through me.${c.line ? ` The last one: "${c.line}"` : ''}\n\nSomeone noticed. If it feels bigger than today, talk to a person you trust, not just me.`,
        unknown: `I can't measure that one, and I won't pretend to. If it feels heavy, talk to a person you trust today, not just me.`,
      },
      label: {
        uncheckable: c.of >= 4
          ? `I can't check a word like that. I can only count days. You did it ${count} in ${c.scope}.${by}`
          : `I can't check a word like that. I can only count days, and I don't have many yet.`,
      },
    };
    const heavy = /worthless|hopeless|useless|hate myself|wrong with me/i.test(quote || '') ? `\n\nIf that feeling sticks around, tell an adult you trust. You don't have to earn help.` : '';
    return head + B[c.claim][c.verdict] + heavy;
  },
  afterCheck: (tiny) => `So, today. Just the tiny one: ${tiny}. Send a photo and it goes on the record.`,
  exhibit: (w) => w.hard ? `${niceDate(w.date)}. You told me "${w.hard}". You did it anyway.` : `${niceDate(w.date)}. Photo checked.`,
  witness: (n) => `And this is from you, on ${niceDate(n.date)}, on a good day:\n\n"${n.text}"`,
  noWork: () => `I haven't checked anything for you yet.`,
  work: (rows) => `Here's what I counted:\n\n${rows}`,
  askNote: () => `One more thing while it's a good day. Write one line to yourself for the next bad one. I'll keep it and give it back when you need it.`,
  noteKept: () => `Got it. I'll save it for a day you need it.`,
  noteMean: () => `I wouldn't let a friend send you that. Try again, like you're talking to someone you like.`,

  // ---- setup ----
  hello: () => `I'm Oxygen. I'm an AI, not a person.\n\nEvery morning I give you one tiny task. You send a photo. If you skip, I'll say so. If it's a bad day, the task shrinks until you can do it.\n\nAre you 13 or older, and is a parent OK with you using this?`,
  tooYoung: () => `Then this isn't for you yet. Come back when it's a yes. I didn't save anything.`,
  askName: () => `What should I call you? First name only.`,
  askTask: () => `What's the one thing? Pick one, or type your own.`,
  askTime: (l) => `Good. On a bad day it shrinks to: ${l.steps[2]}.\n\nWhen should I text you? Pick one, or type a time like 6:50.`,
  badTime: () => `I didn't get that. Type a morning time like 6:50.`,
  askConsequence: () => `If you skip, what do you give up? You pick now so you can't argue later.`,
  askFriend: () => `Last one. Who should I tell if you skip? Type their first name, or send SKIP.`,
  friendLink: (name, link) => `Send this to ${name}. Nothing happens unless they say yes:\n${link}`,
  ready: (u, when) => `All set. First ask: ${when}.\n\nSend HELP any time.`,
};
