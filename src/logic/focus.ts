/* The chronograph's book: minutes of real work, where they went and when they come easiest. */
import { DAY, weekFrom, type DayKey } from './time.ts';
import type { Habit, Session, State } from './types.ts';

export const minutesOn = (k: DayKey, s: State) => Math.round(s.sessions.reduce((sum, x) => sum + (x.day === k ? x.minutes : 0), 0));
export const weekMinutes = (k: DayKey, s: State) => weekFrom(k).map((d) => minutesOn(d, s));
export const spentOn = (item: string, s: State) => Math.round(s.sessions.reduce((sum, x) => sum + (x.item === item ? x.minutes : 0), 0));

/** The three hours of the day in which most of the work gets done; null until there is enough of it to tell. */
export function bestHours(s: State): { from: number; to: number } | null {
  const last = s.sessions.slice(-60);
  if (last.length < 8) return null;
  const hours = new Array<number>(24).fill(0);
  for (const x of last) { const h = new Date(x.start).getHours(); hours[h] = (hours[h] ?? 0) + x.minutes; }
  const three = hours.map((_, h) => (hours[h] ?? 0) + (hours[(h + 1) % 24] ?? 0) + (hours[(h + 2) % 24] ?? 0)), top = Math.max(...three), from = three.indexOf(top);
  return { from: from * 60, to: ((from + 3) * 60) % DAY };
}

/** Reading before sleep, a walk or a breathing exercise are timed here too, but they are not concentration. */
export function isWork(habit: string | null, s: State): boolean {
  const h = habit ? s.habits.find((x) => x.id === habit) : null;
  return !h || h.seed === 'focus' || h.seed === 'invatat' || (h.seed === null && (h.area === 0 || h.area === 4));
}
const adds = (h: Habit, x: Session, s: State) => h.kind === 'time' && (h.id === x.habit || (h.seed === 'focus' && isWork(x.habit, s)));
/** Writes a session down, and lets the habits it belongs to grow by its minutes. */
export function record(x: Session, minute: number, s: State): void {
  if (isWork(x.habit, s)) s.sessions.push(x);
  const log = (s.log[x.day] ??= {});
  for (const h of s.habits) {
    if (!adds(h, x, s) || h.since > x.day || (h.until && h.until < x.day)) continue;
    const before = log[h.id], v = Math.round((before?.v ?? 0) + x.minutes);
    log[h.id] = { v, ...(before?.s === 'small' ? { s: 'small' as const } : {}), at: minute };
  }
}
/** Takes a session back, together with what it had added. */
export function forget(x: Session, s: State): void {
  s.sessions = s.sessions.filter((y) => y !== x);
  const log = s.log[x.day];
  for (const h of s.habits) {
    const m = log?.[h.id];
    if (!log || !m || !adds(h, x, s)) continue;
    const v = Math.max(0, Math.round(m.v - x.minutes));
    if (v || m.s) log[h.id] = { ...m, v }; else delete log[h.id];
  }
}
