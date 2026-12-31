/* The phone's calendar: things of the plan go out with an alarm, shifts come in from a file exported by a shift app. */
import { chores, kept, look, weekState, type Chore } from './habits.ts';
import { slots } from './plan.ts';
import { shapeOf } from './rhythm.ts';
import { add, between, clamp, DAY, dateOf, isKey, minuteOf, monday, weekday, type DayKey } from './time.ts';
import type { ShiftType, State } from './types.ts';

const two = (n: number) => String(n).padStart(2, '0');
const stamp = (k: DayKey, m: number) => `${add(k, Math.floor(m / DAY)).replaceAll('-', '')}T${two(Math.floor((m % DAY) / 60))}${two(m % 60)}00`;
/** A line of such a file holds at most 75 bytes; what is longer goes on after a break and a space. */
function folded(line: string): string {
  let out = '', room = 75;
  for (const c of line) { const size = new TextEncoder().encode(c).length; if (size > room) { out += '\r\n '; room = 74; } out += c; room -= size; }
  return out;
}
const safe = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

/** A habit of so many times a week rings as many times as are still needed, spread evenly over the days left in the week. */
function rings(c: Chore, k: DayKey, from: DayKey, s: State): boolean {
  if (kept(c.look) || c.look === 'skip') return false;
  if (!c.week) return true;
  const start = kept(look(c.habit, from, s)) ? add(from, 1) : from, first = monday(k) > start ? monday(k) : start, left = 7 - weekday(first), at = between(first, k), wanted = c.week.times - (weekState(c.habit, first, s)?.done ?? 0);
  return wanted > 0 && Math.floor((at * wanted) / left) !== Math.floor(((at - 1) * wanted) / left);
}
/** The next days of the plan and, if wanted, of the habits; every one of them rings. What is already behind `minute` stays out. */
export function calendar(from: DayKey, days: number, withHabits: boolean, s: State, minute = 0, habitDays = days): { text: string; events: number } {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Cadran//RO', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Cadran', 'REFRESH-INTERVAL;VALUE=DURATION:PT15M', 'X-PUBLISHED-TTL:PT15M'], now = dateOf(from).toISOString().replace(/[-:]|\.\d+/g, '');
  let events = 0;
  const event = (uid: string, k: DayKey, at: number, long: number, name: string, before: number | null) => {
    if (k === from && at < minute) return;
    events++;
    lines.push('BEGIN:VEVENT', `UID:${uid}@cadran`, `DTSTAMP:${now}`, `DTSTART:${stamp(k, at)}`, `DTEND:${stamp(k, at + long)}`, `SUMMARY:${safe(name)}`);
    if (before !== null) lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${safe(name)}`, `TRIGGER:-PT${before}M`, 'END:VALARM');
    lines.push('END:VEVENT');
  };
  for (let i = 0; i < days; i++) {
    const k = add(from, i);
    for (const x of slots(k, s)) if (x.at !== null && !x.done) event(`${x.item.id}-${k}`, k, x.at, x.long, x.item.name, x.item.remind === undefined ? 10 : x.item.remind);
    const shape = shapeOf(k, s);
    // the tick for waking up stands a little after it, the alarm must not
    if (withHabits && i < habitDays) for (const c of chores(k, s, shape)) if (rings(c, k, from, s)) event(`${c.habit.id}-${k}`, k, c.habit.seed === 'somn' ? shape.wake : c.at, clamp(c.habit.kind === 'time' ? c.goal : 10, 5, 120), c.habit.name, 0);
  }
  lines.push('END:VCALENDAR');
  return { text: lines.map((x) => `${folded(x)}\r\n`).join(''), events };
}

export interface Found { shifts: Record<DayKey, string>; types: ShiftType[] }
/** Reads the shifts out of a calendar file: whatever lasts between five and sixteen hours counts as one. */
export function shiftsFrom(text: string, known: ShiftType[]): Found {
  const rows = text.replace(/\r?\n[ \t]/g, '').split(/\r?\n/), out: Found = { shifts: {}, types: [] };
  let on: { start?: string; end?: string; name?: string } | null = null;
  const when = (v: string): { k: DayKey; m: number | null } | null => {
    const m = /^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)\d\d(Z?))?$/.exec(v.trim());
    if (!m) return null;
    const k = `${m[1]}-${m[2]}-${m[3]}`;
    if (!isKey(k)) return null;
    if (m[4] === undefined) return { k, m: null };
    if (!m[6]) return { k, m: Number(m[4]) * 60 + Number(m[5]) };
    const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5])));
    return { k: `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`, m: minuteOf(d) };
  };
  for (const row of rows) {
    const cut = row.indexOf(':'), name = row.slice(0, cut).split(';')[0]?.toUpperCase() ?? '', v = row.slice(cut + 1);
    if (row.startsWith('BEGIN:VEVENT')) on = {};
    else if (on && name === 'DTSTART') on.start = v;
    else if (on && name === 'DTEND') on.end = v;
    else if (on && name === 'SUMMARY') on.name = v.replace(/\\([,;\\])/g, '$1').trim();
    else if (on && row.startsWith('END:VEVENT')) {
      const a = when(on.start ?? ''), b = when(on.end ?? ''), label = on.name ?? '';
      on = null;
      if (!a || a.m === null || !b || b.m === null) continue;
      const long = Math.round((dateOf(b.k).getTime() - dateOf(a.k).getTime()) / 864e5) * DAY + b.m - a.m, from = a.m, to = b.m;
      if (long < 300 || long > 960) continue;
      let type = [...known, ...out.types].find((t) => t.from === from && t.to === to);
      if (!type) { type = { id: `i${from}-${to}`, name: label.slice(0, 30) || 'Tură', short: (label.replace(/[^\p{L}\d]/gu, '').slice(0, 1) || 'T').toUpperCase(), from, to }; out.types.push(type); }
      out.shifts[a.k] = type.id;
    }
  }
  return out;
}
