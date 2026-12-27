/* Goals: where each one stands, whether it keeps pace with its date, what comes next, and the plans that guard it. */
import { begin } from './acts.ts';
import { templateOf } from './goalbook.ts';
import { alive, isPaused } from './habits.ts';
import { newId } from './store.ts';
import { add, between, clamp, type DayKey } from './time.ts';
import type { Area, Goal, Plan, State, Step } from './types.ts';

export const open = (g: Goal) => !g.done && !g.shelved;
export const openGoals = (s: State) => s.goals.filter(open);
/** The last number written for it, or where it started. */
export const current = (g: Goal): number | null => (g.measure ? g.measure.log.at(-1)?.[1] ?? g.measure.from : null);

/** 0 to 1. A number measured says it best; without one, the share of steps done. */
export function progress(g: Goal): number {
  if (g.done) return 1;
  const m = g.measure, now = current(g);
  if (m && now !== null) return clamp((now - m.from) / (m.to - m.from), 0, 1);
  return g.steps.length ? g.steps.filter((x) => x.done).length / g.steps.length : 0;
}

export type Pace = 'ahead' | 'on' | 'behind';
/** Set against the share of time gone by; a goal without a date has no pace. The first week says nothing yet. */
export function pace(g: Goal, today: DayKey): Pace | null {
  if (!g.due || g.done || between(g.since, today) < 7) return null;
  const whole = Math.max(1, between(g.since, g.due)), gone = clamp(between(g.since, today) / whole, 0, 1), gap = progress(g) - gone;
  return gap >= 0.05 ? 'ahead' : gap >= -0.12 ? 'on' : 'behind';
}
export const nextStep = (g: Goal): Step | null => g.steps.find((x) => !x.done) ?? null;
/** Steps whose date has passed and are not done. */
export const lateSteps = (g: Goal, today: DayKey) => g.steps.filter((x) => !x.done && x.due !== null && x.due < today);

/** Spreads the steps evenly over the weeks, the last one on the day of the goal. */
function dated(names: string[], since: DayKey, due: DayKey | null): Step[] {
  const days = due ? Math.max(names.length, between(since, due)) : 0;
  return names.map((name, i) => ({ id: newId(), name, due: due ? add(since, Math.round(((i + 1) * days) / names.length)) : null, done: null }));
}

export interface Draft { name: string; area: Area; why: string; due: DayKey | null; measure: { unit: string; from: number; to: number } | null; steps: string[] }
export function addGoal(d: Draft, today: DayKey, s: State): Goal {
  const g: Goal = { id: newId(), name: d.name.trim().slice(0, 120), area: d.area, seed: null, why: d.why.trim().slice(0, 400), since: today, due: d.due, measure: d.measure && d.measure.from !== d.measure.to ? { ...d.measure, log: [] } : null, steps: dated(d.steps.map((x) => x.trim()).filter(Boolean).slice(0, 40), today, d.due), habits: [], woop: null, done: null, shelved: false };
  s.goals.push(g);
  return g;
}

/** A goal of the library, with its dated steps. Only the habits asked for begin; the ones already running are tied to it. */
export function fromTemplate(id: string, today: DayKey, s: State, start: string[] = [], from?: number): Goal | null {
  const t = templateOf(id);
  if (!t) return null;
  const due = add(today, t.weeks * 7), measure = t.measure ? { ...t.measure, from: from ?? t.measure.from, log: [] } : null;
  const g: Goal = { id: newId(), name: t.name, area: t.area, seed: t.id, why: '', since: today, due, measure: measure && measure.from !== measure.to ? measure : null, steps: dated(t.steps, today, due), habits: [], woop: null, done: null, shelved: false };
  for (const seed of start) begin(seed, today, s);
  g.habits = t.habits.flatMap((seed) => { const h = s.habits.find((x) => x.seed === seed && alive(x, today)); return h ? [h.id] : []; });
  s.goals.push(g);
  return g;
}
/** Habits of the template that are not running yet: offered in the goal, one tap each. */
export function missing(g: Goal, today: DayKey, s: State): string[] {
  const t = templateOf(g.seed);
  return t ? t.habits.filter((seed) => !s.habits.some((h) => h.seed === seed && alive(h, today) && !isPaused(h, today))) : [];
}
/** Begins a habit for the goal and ties it on. */
export function carry(g: Goal, seed: string, today: DayKey, s: State): boolean {
  const h = begin(seed, today, s);
  if (!h) return false;
  if (!g.habits.includes(h.id)) g.habits.push(h.id);
  return true;
}
export function tie(g: Goal, habit: string): void { g.habits = g.habits.includes(habit) ? g.habits.filter((x) => x !== habit) : [...g.habits, habit]; }

export function toggleStep(g: Goal, id: string, today: DayKey): boolean {
  const x = g.steps.find((y) => y.id === id);
  if (!x) return false;
  x.done = x.done ? null : today;
  return x.done !== null;
}
export function addStep(g: Goal, name: string, due: DayKey | null): Step | null {
  const words = name.trim().slice(0, 120);
  if (!words || g.steps.length >= 40) return null;
  const x: Step = { id: newId(), name: words, due, done: null };
  g.steps.push(x);
  return x;
}
export function dropStep(g: Goal, id: string): void { g.steps = g.steps.filter((x) => x.id !== id); }

/** A new reading of the number; a second one on the same day replaces the first. */
export function logMeasure(g: Goal, value: number, today: DayKey): void {
  if (!g.measure || !Number.isFinite(value)) return;
  const log = g.measure.log.filter(([k]) => k !== today);
  log.push([today, value]);
  g.measure.log = log.sort((a, b) => a[0].localeCompare(b[0]));
}
/** Done when the target is reached, whatever the steps say. */
export function reached(g: Goal): boolean {
  const m = g.measure, now = current(g);
  return !!m && now !== null && (m.to >= m.from ? now >= m.to : now <= m.to);
}
export function finish(g: Goal, today: DayKey): void { g.done = g.done ? null : today; }
export function removeGoal(g: Goal, s: State): void {
  s.goals = s.goals.filter((x) => x !== g);
  s.plans = s.plans.filter((p) => p.goal !== g.id);
}

// ---- if, then
export function addPlan(when: string, then: string, goal: string | null, s: State, now: number): Plan | null {
  const w = when.trim().replace(/^dac[ăa]\s+/i, '').slice(0, 200), t = then.trim().replace(/^atunci\s+/i, '').slice(0, 200);
  if (!w || !t) return null;
  const p: Plan = { id: newId(), when: w, then: t, goal, at: now };
  s.plans.push(p);
  return p;
}
export const plansOf = (g: Goal, s: State) => s.plans.filter((p) => p.goal === g.id);
