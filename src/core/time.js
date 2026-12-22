// Local-time helpers. Everything the engine decides is based on the teen's own clock.
const cache = new Map();

function slow(ts, tz) {
  if (!cache.has(tz)) {
    cache.set(tz, new Intl.DateTimeFormat('en-US', {
      timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
    }));
  }
  const p = {};
  for (const { type, value } of cache.get(tz).formatToParts(ts)) p[type] = +value;
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute);
}

// Clocks only ever change on a quarter hour, so look the offset up once per quarter hour and remember it.
const QUARTER = 900000, offsets = new Map();
export function local(ts, tz) {
  const q = Math.floor(ts / QUARTER), key = tz + q;
  if (!offsets.has(key)) {
    if (offsets.size > 5000) offsets.clear();
    offsets.set(key, slow(q * QUARTER, tz) - q * QUARTER);
  }
  const d = new Date(ts + offsets.get(key));
  return { date: d.toISOString().slice(0, 10), min: d.getUTCHours() * 60 + d.getUTCMinutes(), dow: d.getUTCDay() };
}

export const toMin = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };

export function clock(min) {
  const h = Math.floor(min / 60) % 24, m = String(min % 60).padStart(2, '0');
  return `${h % 12 || 12}:${m} ${h < 12 ? 'AM' : 'PM'}`;
}

export function addDays(date, n) {
  const d = new Date(date + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

// Monday of the week a date is in.
export const weekOf = (date) => addDays(date, -((new Date(date + 'T12:00:00Z').getUTCDay() + 6) % 7));

export function niceDate(date) {
  return new Date(date + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
}

const inside = (min, from, to) => (from <= to ? min >= from && min < to : min >= from || min < to);

// May Oxygen start a conversation right now? (Replies are always allowed.)
export function canPing(user, ts) {
  const t = local(ts, user.tz);
  if (inside(t.min, toMin(user.quiet.from), toMin(user.quiet.to))) return false;
  const s = user.school;
  return !(s && s.days.includes(t.dow) && inside(t.min, toMin(s.from), toMin(s.to)));
}
