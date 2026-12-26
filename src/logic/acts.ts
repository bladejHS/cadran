/* Everything a tap can change. Each act takes the state and changes it in place; the way back is a copy kept by the caller. */
import { plant, seedOf } from './catalogue.ts';
import { alive, dayScore, goalOn, isEasy, isPaused, kept, look, markOf } from './habits.ts';
import { shapeOf } from './rhythm.ts';
import { extend } from './rota.ts';
import { newId } from './store.ts';
import { slotOf } from './plan.ts';
import { add, clamp, DAY, isKey, type DayKey } from './time.ts';
import type { Change, Habit, Item, Mark, Repeat, State } from './types.ts';

// ---- habits
const put = (h: Habit, k: DayKey, m: Mark, s: State) => { (s.log[k] ??= {})[h.id] = m; };
const wipe = (h: Habit, k: DayKey, s: State) => { const log = s.log[k]; if (log) { delete log[h.id]; if (!Object.keys(log).length) delete s.log[k]; } };
/** One tap: done, or not done any more. `minute` is left out for a day gone by. */
export function tick(h: Habit, k: DayKey, s: State, minute?: number): boolean {
  const l = look(h, k, s), on = !kept(l) && l !== 'skip' && l !== 'slip';
  if (on) put(h, k, { v: Math.max(goalOn(h, k), markOf(h, k, s)?.v ?? 0), ...(minute === undefined ? {} : { at: minute }) }, s);
  else wipe(h, k, s);
  return on;
}
/** What a tap in the list means: on a day after which little can be asked, the short version. */
export function tap(h: Habit, k: DayKey, s: State, minute?: number): boolean {
  return isEasy(h, k, s) && !kept(look(h, k, s)) && look(h, k, s) !== 'skip' ? setSpecial(h, k, 'small', s, minute) : tick(h, k, s, minute);
}
export function setValue(h: Habit, k: DayKey, v: number, s: State, minute?: number): void {
  const old = markOf(h, k, s);
  if (v <= 0) { wipe(h, k, s); return; }
  put(h, k, { v: Math.round(v), ...(old?.s === 'small' && v < goalOn(h, k) ? { s: 'small' as const } : {}), ...(minute === undefined ? (old?.at === undefined ? {} : { at: old.at }) : { at: minute }) }, s);
}
/** The short version, or left out for today: a second tap takes it back. */
export function setSpecial(h: Habit, k: DayKey, kind: 'small' | 'skip', s: State, minute?: number): boolean {
  const old = markOf(h, k, s);
  if (old?.s === kind) { if (old.v > 0) put(h, k, { v: old.v, ...(old.at === undefined ? {} : { at: old.at }) }, s); else wipe(h, k, s); return false; }
  put(h, k, { v: kind === 'small' ? Math.min(old?.v ?? 0, goalOn(h, k) - 1) : 0, s: kind, ...(minute === undefined ? {} : { at: minute }) }, s);
  return true;
}
/** The hour of waking up: half an hour from the plan is a whole tick, an hour is a small one. */
export function wakeAt(k: DayKey, minute: number, s: State): 'done' | 'small' | 'slip' {
  const off = Math.abs(minute - shapeOf(k, s).wake), how = off <= 30 ? 'done' : off <= 60 ? 'small' : 'slip';
  s.woke[k] = clamp(Math.round(minute), 0, DAY - 1);
  for (const h of s.habits) if (h.seed === 'somn' && alive(h, k) && !isPaused(h, k)) put(h, k, how === 'done' ? { v: 1, at: minute } : { v: 0, s: how, at: minute }, s);
  return how;
}
export function setGoal(h: Habit, goal: number, today: DayKey): void {
  const last = h.goals.at(-1);
  if (last && last[0] >= today) last[1] = goal; else if (last?.[1] !== goal) h.goals.push([today, goal]);
}
export function pause(h: Habit, today: DayKey): void { if (!isPaused(h, today)) h.paused.push([today, null]); }
export function resume(h: Habit, today: DayKey): void {
  h.paused = h.paused.flatMap(([from, to]): [DayKey, DayKey | null][] => (to !== null && to < today ? [[from, to]] : from < today ? [[from, add(today, -1)]] : []));
}
/** Begins a habit of the catalogue, or takes it up again with everything it had. */
export function begin(id: string, today: DayKey, s: State, start?: number): Habit | null {
  const seed = seedOf(id);
  if (!seed) return null;
  s.queue = s.queue.filter((x) => x !== id);
  const old = s.habits.find((h) => h.seed === id);
  if (old) {
    if (old.until && old.until < today) { const gap = add(old.until, 1); if (gap < today) old.paused.push([gap, add(today, -1)]); old.until = null; }
    resume(old, today);
    return old;
  }
  const h = plant(seed, newId(), today, start);
  s.habits.push(h);
  return h;
}
/** Out of the list, with its history kept; one that never had a tick goes away altogether. */
export function end(h: Habit, today: DayKey, s: State): void {
  const marked = Object.values(s.log).some((day) => day[h.id]);
  if (!marked || h.since >= today) { erase(h, s); return; }
  h.until = add(today, -1);
}
export function erase(h: Habit, s: State): void {
  s.habits = s.habits.filter((x) => x !== h);
  for (const k of Object.keys(s.log)) wipe(h, k, s);
}

// ---- things
export type Draft = Pick<Item, 'name' | 'area' | 'day' | 'at' | 'long' | 'repeat'>;
export function addItem(d: Draft, top: boolean, s: State): Item {
  const item: Item = { ...d, id: newId(), at: d.day ? d.at : null, repeat: d.day ? d.repeat : null, until: null, done: false, over: {}, resume: '', moved: 0 };
  s.items.push(item);
  if (top && item.day) setTop(item, item.day, s);
  return item;
}
export function toggleItem(i: Item, k: DayKey): boolean {
  if (i.repeat) { const o = (i.over[k] ??= {}); if (o.done) delete o.done; else o.done = true; if (!Object.keys(o).length) delete i.over[k]; return o.done === true; }
  i.done = !i.done;
  // one that only waited gets the day it was done on, so that the week can count it
  if (i.done && !i.day) i.day = k;
  if (i.done) i.resume = '';
  return i.done;
}
/** False when the three places are already taken. */
export function setTop(i: Item, k: DayKey, s: State): boolean {
  const list = (s.tops[k] ??= []).filter((id) => { const x = s.items.find((y) => y.id === id); return !!x && slotOf(x, k, s) !== null; });
  if (list.includes(i.id)) { const rest = list.filter((id) => id !== i.id); if (rest.length) s.tops[k] = rest; else delete s.tops[k]; return true; }
  if (list.length >= 3) { s.tops[k] = list; return false; }
  s.tops[k] = [...list, i.id];
  return true;
}
/** A new hour or a new length on one day; for one that repeats, only that day changes. */
export function place(i: Item, k: DayKey, at: number | null, long: number): void {
  if (!i.repeat) { if (long !== i.long) delete i.guess; i.day = k; i.at = at; i.long = long; return; }
  const o: Change = (i.over[k] ??= {});
  if (at !== null) o.at = at;
  o.long = long;
}
/** How often it comes back, from this day on. When something was done on the days before, they stay as they were and a new series begins. */
export function setRepeat(i: Item, k: DayKey, repeat: Repeat | null, s: State): Item {
  const slot = slotOf(i, k, s), done = slot?.done ?? i.done;
  let on = i;
  if (i.repeat && Object.entries(i.over).some(([d, o]) => d < k && o.done)) {
    i.until = add(k, -1);
    on = addItem({ name: i.name, area: i.area, day: k, at: slot?.at ?? i.at, long: slot?.long ?? i.long, repeat }, false, s);
    const top = s.tops[k];
    if (top) s.tops[k] = top.map((id) => (id === i.id ? on.id : id));
  } else { Object.assign(i, { day: k, at: slot ? slot.at : i.at, long: slot?.long ?? i.long, repeat, until: null }); }
  on.done = !repeat && done;
  on.over = repeat && done ? { [k]: { done: true } } : {};
  return on;
}
/** To another day, or back to waiting. A repeated one leaves a copy of itself there. */
export function moveTo(i: Item, from: DayKey, to: DayKey | null, s: State): Item {
  const was = s.tops[from];
  if (was?.includes(i.id)) { const rest = was.filter((id) => id !== i.id); if (rest.length) s.tops[from] = rest; else delete s.tops[from]; }
  if (!i.repeat) { if (i.day && to && to > i.day) i.moved++; i.day = to; if (!to) i.at = null; return i; }
  const slot = slotOf(i, from, s);
  (i.over[from] ??= {}).gone = true;
  return addItem({ name: i.name, area: i.area, day: to, at: to ? slot?.at ?? i.at : null, long: slot?.long ?? i.long, repeat: null }, false, s);
}
export function removeItem(i: Item, k: DayKey, whole: boolean, s: State): void {
  if (i.repeat && !whole) { (i.over[k] ??= {}).gone = true; return; }
  // what was done on past days stays in the numbers: the rest of the series ends
  if (i.repeat && Object.entries(i.over).some(([d, o]) => d < k && o.done)) { i.until = add(k, -1); return; }
  s.items = s.items.filter((x) => x !== i);
  for (const [d, list] of Object.entries(s.tops)) { const rest = list.filter((id) => id !== i.id); if (rest.length) s.tops[d] = rest; else delete s.tops[d]; }
}

// ---- the end of the day
export function closeDay(k: DayKey, good: string, s: State, now: number, minute: number): void {
  const lines = good.split('\n').filter((x) => x.trim()).length;
  for (const h of s.habits) {
    if (!alive(h, k) || isPaused(h, k)) continue;
    if (h.seed === 'inchide') put(h, k, { v: 1, at: minute }, s);
    if (h.seed === 'bine' && lines) put(h, k, lines >= 3 ? { v: 1, at: minute } : { v: 0, s: 'small', at: minute }, s);
  }
  s.closed[k] = { at: now, good: good.trim(), ...dayScore(k, s) };
}

/** Does what a piece of advice proposed. Answers false when the screen has to do it. */
export function follow(code: string, today: DayKey, s: State, minute: number): boolean {
  const [what, id = '', extra, more] = code.split(':');
  if (what === 'place') {
    const i = s.items.find((x) => x.id === id), slot = i && isKey(extra) ? slotOf(i, extra, s) : null, at = Number(more);
    if (!i || !slot || !Number.isFinite(at)) return false;
    place(i, slot.day, at, slot.long);
    return true;
  }
  if (what === 'rota') return extend(s);
  if (what === 'easy') { if (!s.easy.includes(id)) s.easy.push(id); return true; }
  const h = s.habits.find((x) => x.id === id), n = Number(extra);
  if (what === 'seed') return begin(id, today, s) !== null;
  if (!h) return false;
  if (what === 'small') { setSpecial(h, today, 'small', s, minute); return true; }
  if (what === 'goal' && n > 0) { setGoal(h, n, today); return true; }
  if (what === 'hour' && Number.isFinite(n)) { h.at = clamp(Math.round(n), 0, DAY - 1); return true; }
  if (what === 'pause') { pause(h, today); return true; }
  return false;
}
