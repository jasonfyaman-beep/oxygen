// Everything the Oxygen app needs to draw one person's screen, as plain data.
// The web demo and the real bot both use this, so the app looks and works the same in both.
import { local, clock, addDays, niceDate } from './time.js';
import { week } from './atom.js';
import { record } from './claims.js';

const KEEP = 60; // chat lines kept for the app

// One line of the chat, saved without any photo inside it. Photos are named by the day they belong to.
export function entry(u, m, at) {
  const day = (ref) => u.wins?.find((w) => w.photo === ref)?.date ?? null;
  const e = { who: m.who ?? 'ox', kind: m.kind, text: m.text ?? '', at };
  if (m.buttons) e.buttons = m.buttons;
  if (m.look) e.look = m.look;
  if (m.photo) e.day = day(m.photo);
  if (m.album?.length) e.days = m.album.map((a) => day(a.photo)).filter(Boolean);
  if (m.check) { const { claim, verdict, n, of, unit, checked, onTrust, quote } = m.check; e.check = { claim, verdict, n, of, unit, checked, onTrust, quote }; }
  return e;
}
export function remember(log, e) { e.id = (log.at(-1)?.id ?? 0) + 1; log.push(e); if (log.length > KEEP) log.splice(0, log.length - KEEP); return e; }

// `pic(win)` turns a saved win into something the screen can load.
export function view(u, now, log, pic) {
  const t = local(now, u.tz), d = u.days[t.date], last15 = record(u, t.date).slice(-15), rung = d?.rung ?? 0;
  const days = Object.values(u.days).filter((x) => ['won', 'missed', 'rest'].includes(x.status)).sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 60).map((x) => {
    const w = u.wins.find((y) => y.date === x.date);
    return { date: x.date, label: niceDate(x.date), status: x.status, hard: x.hard ?? null, step: w?.step ?? u.ladder.steps[x.rung ?? 0], rung: w?.rung ?? 0, trust: !!w?.trust, sees: w?.sees ?? '', pic: w ? pic(w) : null };
  });
  return {
    name: u.name, friend: u.friend?.ok ? u.friend.name : null, setup: !!u.setup, paused: !!u.paused, hold: !!u.hold,
    time: clock(t.min), day: niceDate(t.date), date: t.date, askAt: clock(t.dow === 0 || t.dow === 6 ? u.weekendMin : u.askMin),
    today: { step: u.ladder.steps[rung], tiny: u.ladder.steps[2], rung, status: d?.status ?? 'open', asked: !!d?.askedAt, hard: !!d?.hard },
    week: week(u, t.date), record: { did: last15.filter((x) => x.did).length, of: last15.length },
    dots: Array.from({ length: 28 }, (_, i) => { const x = addDays(t.date, i - 27), y = days.find((z) => z.date === x); return y?.status === 'won' ? (y.trust ? 'trust' : 'did') : y?.status === 'missed' ? 'missed' : 'off'; }),
    total: u.wins.length, days, log: log.map((e) => ({ ...e, clock: clock(local(e.at, u.tz).min) })),
  };
}
