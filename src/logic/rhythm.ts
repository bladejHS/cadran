/* The shape of a day: the shift, when to wake, when to sleep, and at which hour each part of the day falls. With shifts
   it is all worked out again for every day, so that the habits move together with the sleep. */
import { add, between, DAY, keyOf, minuteOf, type DayKey } from './time.ts';
import type { Habit, Moment, ShiftType, State } from './types.ts';

export interface Stretch { from: number; to: number }
export interface Shape {
  day: DayKey;
  /** `to` passes 1440 when the shift ends on the next date. */
  shift: (ShiftType & Stretch) | null;
  night: boolean;
  wake: number; bed: number;
  /** The sleep that ends at `wake`; it may begin before midnight. */
  slept: Stretch;
  nap: Stretch | null;
  /** The minute this day begins: until then what is ticked belongs to the day before. */
  dawn: number;
}
type Rules = Pick<State, 'wake' | 'need' | 'prep' | 'shiftWork' | 'shiftTypes' | 'shifts'>;

/** From the end of a shift to being asleep. */
const HOME = 60;

export function shiftOn(k: DayKey, s: Rules): (ShiftType & Stretch) | null {
  const type = s.shiftWork ? s.shiftTypes.find((t) => t.id === s.shifts[k]) : undefined;
  return type ? { ...type, to: type.to <= type.from ? type.to + DAY : type.to } : null;
}
export const crosses = (shift: Stretch | null) => !!shift && shift.to > DAY;

function wakeOf(k: DayKey, s: Rules): number {
  const before = shiftOn(add(k, -1), s), now = shiftOn(k, s);
  if (before && crosses(before)) {
    // after a night: the whole sleep when another night follows, a shorter one when the days are coming back
    const from = before.to - DAY + HOME, wake = from + (crosses(now) ? s.need : Math.max(270, s.need - 180));
    return now ? Math.max(from + 60, Math.min(wake, now.from - s.prep)) : wake;
  }
  return Math.max(0, now ? Math.min(s.wake, now.from - s.prep) : s.wake);
}
function bedOf(k: DayKey, s: Rules): number {
  const now = shiftOn(k, s), wish = DAY + wakeOf(add(k, 1), s) - s.need;
  if (now && crosses(now)) return now.to + HOME;
  return now ? Math.max(wish, now.to + HOME) : wish;
}
function dawnOf(k: DayKey, s: Rules): number {
  const before = shiftOn(add(k, -1), s);
  return before && crosses(before) ? Math.min(before.to - DAY + HOME + 90, wakeOf(k, s)) : Math.min(240, Math.max(0, wakeOf(k, s) - 30));
}

export function shapeOf(k: DayKey, s: Rules): Shape {
  const shift = shiftOn(k, s), night = crosses(shift), wake = wakeOf(k, s), slept = { from: bedOf(add(k, -1), s) - DAY, to: wake };
  const nap = shift && night && shift.from - 210 - wake >= 300 ? { from: shift.from - 210, to: shift.from - 120 } : null;
  return { day: k, shift, night, wake, bed: bedOf(k, s), slept, nap, dawn: dawnOf(k, s) };
}

/** The day being lived, which after midnight is still the one before. */
export function dayAt(ms: number, s: Rules): DayKey {
  const d = new Date(ms), k = keyOf(d);
  return minuteOf(d) < dawnOf(k, s) ? add(k, -1) : k;
}
/** The minute counted from the midnight of `k`, whatever the date is by now. */
export function minuteIn(k: DayKey, ms: number): number { const d = new Date(ms); return between(k, keyOf(d)) * DAY + minuteOf(d); }

const inside = (m: number, x: Stretch | null) => !!x && m >= x.from && m < x.to;

/** The hour a part of the day falls at. */
export function momentAt(moment: Moment, d: Shape): number {
  const { wake, bed, shift } = d;
  if (moment === 'wake') return wake + 15;
  if (moment === 'bed') return bed - 30;
  if (moment === 'morning') {
    const at = wake + 75;
    return shift && at > shift.from - 45 && at < shift.to ? wake + 25 : at;
  }
  if (moment === 'noon') return 780 >= wake + 90 && 780 <= bed - 120 ? 780 : wake + Math.round((bed - wake) * 0.4);
  if (moment === 'afternoon') {
    if (shift && shift.to + 60 <= bed - 150) return shift.to + 60;
    if (shift) {
      const before = shift.from - 180;
      return d.nap && inside(before, d.nap) ? d.nap.from - 60 : before >= wake + 60 ? before : Math.min(shift.to + 30, bed - 30);
    }
    return Math.min(Math.max(1020, wake + 120), bed - 180);
  }
  const at = bed - 150;
  if (!inside(at, shift) || !shift) return at;
  return shift.from - 120 >= wake + 30 ? shift.from - 120 : shift.to + 30;
}

/** From when on the day can be closed: the last hours before sleep, though never while still at work. */
export const closingAt = (d: Shape): number => (d.shift && inside(d.bed - 150, d.shift) ? d.shift.to : d.bed - 150);

/** When a habit falls on that day. A fixed hour gives way to the part of the day when it lands in a shift or in sleep. */
export function hourOf(h: Pick<Habit, 'moment' | 'at' | 'ahead' | 'rhythm'>, d: Shape): number {
  if (h.rhythm.type === 'night' && d.shift) return d.nap?.from ?? d.shift.from - 150;
  if (h.at === null) return h.ahead === null ? momentAt(h.moment, d) : Math.max(d.wake + 15, d.bed - h.ahead);
  const at = h.at < d.dawn ? h.at + DAY : h.at;
  return at < d.wake || at > d.bed || inside(at, d.shift) ? momentAt(h.moment, d) : at;
}
