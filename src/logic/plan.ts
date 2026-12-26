/* The plan: things with an hour, things for a day, things that only wait. And the free room between them. */
import { shapeOf, type Shape, type Stretch } from './rhythm.ts';
import { between, clamp, dateOf, DAY, weekday, type DayKey } from './time.ts';
import type { Area, Item, State } from './types.ts';

/** One thing on one day; a repeated one gives a slot for each of its days. */
export interface Slot { key: string; item: Item; day: DayKey; at: number | null; long: number; done: boolean; top: number }

export function falls(i: Item, k: DayKey): boolean {
  if (!i.day || k < i.day || (i.until && k > i.until)) return false;
  if (!i.repeat) return k === i.day;
  if (i.repeat.type === 'days') return i.repeat.days.includes(weekday(k));
  if (i.repeat.type === 'every') return between(i.day, k) % i.repeat.n === 0;
  // on the 31st, a shorter month has it on its last day
  const wanted = dateOf(i.day).getDate(), d = dateOf(k), last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  return d.getDate() === Math.min(wanted, last);
}
export function slotOf(i: Item, k: DayKey, s: State): Slot | null {
  const o = i.over[k];
  if (!falls(i, k) || o?.gone) return null;
  return { key: `${i.id}@${k}`, item: i, day: k, at: o?.at ?? i.at, long: o?.long ?? i.long, done: i.repeat ? o?.done === true : i.done, top: (s.tops[k] ?? []).indexOf(i.id) };
}
export function slots(k: DayKey, s: State): Slot[] {
  return s.items.map((i) => slotOf(i, k, s)).filter((x): x is Slot => x !== null)
    .sort((a, b) => (a.at ?? DAY) - (b.at ?? DAY) || (a.top < 0 ? 9 : a.top) - (b.top < 0 ? 9 : b.top));
}
/** Left behind: single things of a day gone by that were never done. */
export const behind = (today: DayKey, s: State): Item[] => s.items.filter((i) => i.day !== null && i.day < today && !i.repeat && !i.done);
export const waiting = (s: State): Item[] => s.items.filter((i) => i.day === null && !i.done);
export const topsOf = (k: DayKey, s: State): Slot[] => (s.tops[k] ?? []).flatMap((id) => { const i = s.items.find((x) => x.id === id), slot = i ? slotOf(i, k, s) : null; return slot ? [slot] : []; });

/** Time to get to work and back, which nothing else should take. */
const ROAD = 45;
/** What already fills the day: the shift with the way to it, the sleep before a night, and things with an hour. */
export function taken(k: DayKey, s: State, shape: Shape = shapeOf(k, s), but: string[] = []): Stretch[] {
  const out: Stretch[] = [];
  if (shape.shift) out.push({ from: shape.shift.from - ROAD, to: shape.shift.to + ROAD });
  if (shape.nap) out.push({ ...shape.nap });
  for (const x of slots(k, s)) if (x.at !== null && !x.done && !but.includes(x.item.id)) out.push({ from: x.at, to: x.at + x.long });
  return out.sort((a, b) => a.from - b.from);
}
/** The free stretches between waking up and going to sleep, from `after` on. */
export function gaps(k: DayKey, s: State, after = 0, least = 15): Stretch[] {
  const shape = shapeOf(k, s), end = Math.min(shape.bed - 30, DAY * 2), out: Stretch[] = [];
  let at = Math.max(shape.wake + 30, after);
  for (const b of [...taken(k, s, shape), { from: end, to: end }]) {
    if (Math.min(b.from, end) - at >= least) out.push({ from: at, to: Math.min(b.from, end) });
    at = Math.max(at, b.to);
  }
  return out;
}
export const freeMinutes = (k: DayKey, s: State, after = 0) => gaps(k, s, after).reduce((sum, g) => sum + g.to - g.from, 0);

/** How much longer things take than was thought, learned from the chronograph: 1 while there is too little to learn from. */
export function drift(s: State, area?: Area): number {
  const ratios = s.items.filter((i) => i.done && !i.repeat && (area === undefined || i.area === area)).flatMap((i) => {
    const spent = s.sessions.filter((x) => x.item === i.id).reduce((sum, x) => sum + x.minutes, 0);
    return spent >= 5 ? [spent / (i.guess ?? i.long)] : [];
  }).sort((a, b) => a - b);
  return ratios.length < 3 ? 1 : clamp(ratios[Math.floor(ratios.length / 2)] ?? 1, 0.75, 2.5);
}
/** How long it will probably take: what was thought of it at first, stretched by what was learned. */
export const likely = (x: Slot, s: State) => Math.max(5, Math.round(((x.item.guess ?? x.long) * drift(s, x.item.area)) / 5) * 5);

export interface Clash { slot: Slot; why: 'shift' | 'sleep'; /** The nearest hour that would do, if there is one. */ at: number | null }
/** Things of a day that fall in the shift or in the sleep around it, as happens to anything fixed while the shifts turn. */
export function clashes(k: DayKey, s: State): Clash[] {
  const shape = shapeOf(k, s);
  if (!s.shiftWork) return [];
  return slots(k, s).flatMap((slot): Clash[] => {
    if (slot.at === null || slot.done || slot.item.area === 0) return [];
    const { at, long } = slot, over = (x: Stretch | null) => !!x && at < x.to && at + long > x.from, why = over(shape.shift) ? 'shift' : over(shape.slept) || over({ from: shape.bed, to: shape.bed + DAY }) ? 'sleep' : null;
    if (!why) return [];
    const busy = taken(k, s, shape, [slot.item.id]);
    let best: number | null = null;
    for (let m = Math.ceil((shape.wake + 30) / 15) * 15; m + long <= Math.min(shape.bed - 30, DAY); m += 15) if (!busy.some((b) => m < b.to && m + long > b.from) && (best === null || Math.abs(m - at) < Math.abs(best - at))) best = m;
    return [{ slot, why, at: best }];
  });
}

export interface Placement { id: string; at: number; long: number }
/** The part of the day each kind of work goes best in, as hours after waking up. */
const BEST: Record<Area, [number, number]> = { 0: [1.5, 5.5], 1: [8, 12], 2: [6, 13], 3: [9, 14], 4: [1.5, 6], 5: [11, 15] };
/** Finds a place for what has no hour yet on that day, the three that matter first, with a breath between them. */
export function arrange(k: DayKey, s: State, now: number | null): Placement[] {
  const shape = shapeOf(k, s), out: Placement[] = [], busy = taken(k, s, shape), start = Math.max(shape.wake + 45, now === null ? 0 : Math.ceil((now + 5) / 15) * 15), end = shape.bed - 45;
  const loose = slots(k, s).filter((x) => x.at === null && !x.done).sort((a, b) => (a.top < 0 ? 9 : a.top) - (b.top < 0 ? 9 : b.top) || b.long - a.long);
  for (const x of loose) {
    const long = Math.max(10, likely(x, s)), [lo, hi] = BEST[x.item.area];
    let best: { at: number; cost: number } | null = null;
    for (let at = start; at + long <= end; at += 15) {
      if (at + long > DAY || busy.some((b) => at < b.to + 10 && at + long > b.from - 10)) continue;
      const from = shape.wake + lo * 60, to = shape.wake + hi * 60, off = at < from ? from - at : at + long > to ? at + long - to : 0, cost = off * 2 + (at - start) * 0.25;
      if (!best || cost < best.cost) best = { at, cost };
    }
    if (!best) continue;
    out.push({ id: x.item.id, at: best.at, long });
    busy.push({ from: best.at, to: best.at + long });
  }
  return out.sort((a, b) => a.at - b.at);
}

/** Things that share the same time stand beside each other: which lane, out of how many. */
export function lanes(all: { from: number; to: number }[]): { lane: number; of: number }[] {
  const order = all.map((x, i) => ({ ...x, i })).sort((a, b) => a.from - b.from || b.to - a.to), out: { lane: number; of: number }[] = all.map(() => ({ lane: 0, of: 1 }));
  let group: typeof order = [], end = -1;
  const close = () => {
    const ends: number[] = [];
    for (const x of group) { let lane = ends.findIndex((e) => e <= x.from); if (lane < 0) { lane = ends.length; ends.push(0); } ends[lane] = x.to; const slot = out[x.i]; if (slot) slot.lane = lane; }
    for (const x of group) { const slot = out[x.i]; if (slot) slot.of = ends.length; }
    group = [];
  };
  for (const x of order) { if (x.from >= end && group.length) close(); group.push(x); end = Math.max(group.length === 1 ? -1 : end, x.to); }
  if (group.length) close();
  return out;
}
