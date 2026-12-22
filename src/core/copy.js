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
  excuse: (u, { tiny }) => `Maybe that's true. The tiny one takes less than a minute: ${tiny}. Photo.`,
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
  help: () => `Send a photo when you're done.\nBAD DAY: makes it tiny\nREST: one day off a week\nWINS: your proof gallery\nPAUSE: I go quiet\nFORGET ME: deletes everything`,
  forgot: () => `Done. I deleted your settings, wins and messages from my side. This chat is still on your phone, so delete that too if you want.`,
  badTask: () => `I won't coach that one. Pick something small that's good for you.`,
  badConsequence: (why) => `Not that one. It messes with ${why}. A consequence can cost you fun. It can't cost you health, money or people. Pick another.`,
  busy: () => `Something broke on my side, not yours. Send that again in a minute.`,

  // ---- when it sounds serious. No jokes, no tasks, no pressure. ----
  safety: () => `I'm stopping everything. No tasks, no call-outs, and nobody gets told you skipped.\n\nWhat you said sounds serious, and I'm an AI, so I'm not enough for this. Are you thinking about ending your life?\n\nIf yes, or if you're not sure, call or text 988 now. It's free and open all day and night in the US. If you're in danger right now, or someone is hurting you, call 911.\n\nI don't alert anyone for you. So please tell one adult you trust today. You can just say: "I'm not OK and I need help."`,
  safetyAgain: () => `I'm still not sending tasks. I'm glad you're talking, and you deserve a real person for this.\n\nCall or text 988 any time (US). Call 911 if you're in danger. Is there an adult near you right now?`,
  safetyPhoto: () => `You don't have to prove anything to me right now. No task today.\n\nIf things feel heavy, call or text 988 (US), or go sit near someone you trust.`,
  safetyNext: () => `Checking in. No task. I'm staying quiet until you want me back. When you do, send START.\n\n988 is still there any time, by call or text (US).`,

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
