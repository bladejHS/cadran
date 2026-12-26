/* Which habits a day asks for, how they went, and how deep they have settled. A missed day never wipes out what was
   built: the strength only leans back a little. */
import { crosses, hourOf, shapeOf, shiftOn, type Shape } from './rhythm.ts';
import { add, monday, weekday, weekFrom, type DayKey } from './time.ts';
import type { Habit, Mark, State } from './types.ts';

export type Look = 'done' | 'small' | 'part' | 'skip' | 'slip' | 'open';
export const kept = (l: Look) => l === 'done' || l === 'small';

const pausedOn = (h: Habit, k: DayKey) => h.paused.some(([from, to]) => k >= from && (!to || k <= to));
export const isPaused = (h: Habit, k: DayKey) => pausedOn(h, k);
export const alive = (h: Habit, k: DayKey) => k >= h.since && (!h.until || k <= h.until);
export function asks(h: Habit, k: DayKey, s: State): boolean {
  if (!alive(h, k) || pausedOn(h, k)) return false;
  if (h.rhythm.type === 'days') return h.rhythm.days.includes(weekday(k));
  if (h.rhythm.type === 'night') return crosses(shiftOn(k, s));
  return h.rhythm.type !== 'free' || !shiftOn(k, s);
}
export function goalOn(h: Habit, k: DayKey): number {
  let goal = h.goals[0]?.[1] ?? 1;
  for (const [from, n] of h.goals) if (from <= k) goal = n;
  return goal;
}
export const markOf = (h: Habit, k: DayKey, s: State): Mark | undefined => s.log[k]?.[h.id];
export function look(h: Habit, k: DayKey, s: State): Look {
  const m = markOf(h, k, s);
  if (!m) return 'open';
  if (m.s === 'skip' || m.s === 'slip') return m.s;
  if (m.v >= goalOn(h, k)) return 'done';
  return m.s === 'small' ? 'small' : m.v > 0 ? 'part' : 'open';
}

/** For a habit of so many times a week: how many there are, how many days are left with this one, and whether all of them are needed. */
export function weekState(h: Habit, k: DayKey, s: State): { done: number; before: number; times: number; left: number; must: boolean } | null {
  if (h.rhythm.type !== 'week') return null;
  const days = weekFrom(k), done = days.filter((d) => kept(look(h, d, s))).length, before = days.filter((d) => d < k && kept(look(h, d, s))).length;
  const left = days.filter((d) => d >= k && asks(h, d, s)).length;
  return { done, before, times: h.rhythm.times, left, must: h.rhythm.times - before >= left && before < h.rhythm.times };
}

/** Habits that hold the day together: a short version of them would not mean much. */
const WHOLE = ['somn', 'inchide', 'pui', 'cafea'];
/** A day on which the short version is enough, by the shift that stands on it. */
export const isEasy = (h: Habit, k: DayKey, s: State) => !!h.small && !WHOLE.includes(h.seed ?? '') && s.easy.includes(shiftOn(k, s)?.id ?? '');
export interface Chore { habit: Habit; look: Look; value: number; goal: number; at: number; easy: boolean; week: ReturnType<typeof weekState>; /** Whether the day counts it. */ counts: boolean }
/** What a day asks for, by the hour. */
export function chores(k: DayKey, s: State, shape: Shape = shapeOf(k, s)): Chore[] {
  return s.habits.flatMap((habit): Chore[] => {
    if (!asks(habit, k, s)) return [];
    const l = look(habit, k, s), week = weekState(habit, k, s);
    // enough for this week: it leaves the day, unless this very day is one of them
    if (week && week.before >= week.times && l === 'open') return [];
    return [{ habit, look: l, value: markOf(habit, k, s)?.v ?? 0, goal: goalOn(habit, k), at: hourOf(habit, shape), easy: isEasy(habit, k, s), week, counts: l !== 'skip' && (!week || week.must || kept(l)) }];
  }).sort((a, b) => a.at - b.at);
}
export function dayScore(k: DayKey, s: State): { done: number; due: number } {
  const all = chores(k, s).filter((c) => c.counts);
  return { done: all.filter((c) => kept(c.look)).length, due: all.length };
}

/** Days that asked for the habit and are over, the latest first; the ones left out on purpose are passed over. */
export function lately(h: Habit, before: DayKey, n: number, s: State): { day: DayKey; look: Look }[] {
  const out: { day: DayKey; look: Look }[] = [];
  for (let k = add(before, -1); k >= h.since && out.length < n; k = add(k, -1)) {
    if (!asks(h, k, s)) continue;
    const l = look(h, k, s);
    if (l !== 'skip') out.push({ day: k, look: l });
  }
  return out;
}

/** How settled the habit is, 0 to 1, for every day since it began. Half of it comes in about two weeks, most in two months. */
export function strengths(h: Habit, today: DayKey, s: State): number[] {
  const out: number[] = [], recent: boolean[] = [], end = h.until && h.until < today ? h.until : today;
  let v = 0;
  for (let k = h.since, n = 1; k <= end; k = add(k, 1), n++) {
    const l = look(h, k, s), on = kept(l), pending = k === today && !on;
    if (h.rhythm.type === 'week') {
      recent.push(on); if (recent.length > 7) recent.shift();
      if (!pending && !pausedOn(h, k) && l !== 'skip') {
        const wanted = Math.max(1, (h.rhythm.times * Math.min(n, 7)) / 7), m = Math.pow(0.5, Math.sqrt(h.rhythm.times / 7) / 13);
        v = v * m + Math.min(1, recent.filter(Boolean).length / wanted) * (1 - m);
      }
    } else if (asks(h, k, s) && !pending && l !== 'skip') {
      const m = Math.pow(0.5, 1 / 13);
      v = v * m + (l === 'done' ? 1 : l === 'small' ? 0.75 : 0) * (1 - m);
    }
    out.push(v);
  }
  return out;
}
export const strength = (h: Habit, today: DayKey, s: State) => strengths(h, today, s).at(-1) ?? 0;

/** The unbroken run up to today and the longest one, in days or, for the weekly ones, in weeks. */
export function streak(h: Habit, today: DayKey, s: State): { now: number; best: number; weeks: boolean } {
  let run = 0, best = 0;
  if (h.rhythm.type === 'week') {
    const { times } = h.rhythm;
    for (let w = monday(h.since); w <= today; w = add(w, 7)) {
      // a week with a pause in it, like the one it began in, can add to the run but not end it
      const n = weekFrom(w).filter((d) => kept(look(h, d, s))).length, whole = w >= h.since && add(w, 6) < today && !weekFrom(w).some((d) => pausedOn(h, d));
      if (n >= times) { run++; best = Math.max(best, run); } else if (whole) run = 0;
    }
    return { now: run, best, weeks: true };
  }
  for (let k = h.since; k <= today; k = add(k, 1)) {
    if (!asks(h, k, s)) continue;
    const l = look(h, k, s);
    if (l === 'skip') continue;
    if (kept(l)) { run++; best = Math.max(best, run); } else if (k !== today || l === 'slip') run = 0;
  }
  return { now: run, best, weeks: false };
}

/** How much of the last seven days was kept, 0 to 1; today adds what is done, and takes nothing for what is not yet. */
export function reserve(today: DayKey, s: State): number {
  let done = 0, due = 0;
  for (let i = 0; i < 7; i++) {
    const k = add(today, -i);
    if (!s.born || k < s.born) break;
    const day = dayScore(k, s);
    done += day.done; due += i ? day.due : day.done;
  }
  return due ? done / due : 0;
}
/** Marked as kept, out of all the days that asked, over a stretch of days. */
export function rate(h: Habit, from: DayKey, to: DayKey, today: DayKey, s: State): { done: number; due: number } {
  let done = 0, due = 0;
  if (h.rhythm.type === 'week') {
    let days = 0;
    for (let k = from; k <= to; k = add(k, 1)) { if (kept(look(h, k, s))) done++; if (k <= today && alive(h, k) && !pausedOn(h, k)) days++; }
    due = Math.max(done, Math.round((h.rhythm.times * days) / 7));
    return { done, due };
  }
  for (let k = from; k <= to && k <= today; k = add(k, 1)) {
    if (!asks(h, k, s)) continue;
    const l = look(h, k, s);
    if (l === 'skip' || (k === today && !kept(l))) continue;
    due++; if (kept(l)) done++;
  }
  return { done, due };
}
