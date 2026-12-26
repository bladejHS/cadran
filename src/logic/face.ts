/* A day laid out on the dial: which stretches lie on the ring, where the beads stand, what the small counters show. */
import type { Arc, Bead, Face, SegmentState } from '../dial/stage.ts';
import { chores, kept, reserve, type Look } from './habits.ts';
import { lanes, slots, type Placement } from './plan.ts';
import { shapeOf } from './rhythm.ts';
import { light, moon, sun } from './sky.ts';
import { add, DAY, type DayKey } from './time.ts';
import type { State } from './types.ts';

const SEGMENT: Record<Look, SegmentState> = { done: 'done', small: 'small', part: 'open', open: 'open', slip: 'open', skip: 'skip' };
const RANK: Record<Look, number> = { done: 0, small: 1, part: 2, open: 3, slip: 3, skip: 4 };
/** Beads closer than this would lie on top of each other. */
const APART = 15;

/** Moves things that fall on the same hour a little to each side, so that they stand like pearls on a string. */
export function spread(at: number[], apart = APART): number[] {
  const order = at.map((m, i) => ({ m, i })).sort((a, b) => a.m - b.m), groups: { mid: number; n: number }[] = [];
  for (const x of order) {
    let g = { mid: x.m, n: 1 }, last = groups.at(-1);
    // a group takes in its neighbour as long as the two would touch
    while (last && g.mid - ((g.n - 1) * apart) / 2 - (last.mid + ((last.n - 1) * apart) / 2) < apart) { g = { mid: (last.mid * last.n + g.mid * g.n) / (last.n + g.n), n: last.n + g.n }; groups.pop(); last = groups.at(-1); }
    groups.push(g);
  }
  const out = at.slice();
  let j = 0;
  for (const g of groups) for (let i = 0; i < g.n; i++) { const x = order[j++]; if (x) out[x.i] = g.mid + (i - (g.n - 1) / 2) * apart; }
  return out;
}

export function arcsOf(k: DayKey, minute: number, s: State, ghosts: Placement[] = []): Arc[] {
  const shape = shapeOf(k, s), timed = slots(k, s).flatMap((x) => (x.at === null ? [] : [{ from: x.at, to: x.at + x.long, area: x.item.area, done: x.done }]));
  const mine: Arc[] = [], side = lanes([...timed, ...ghosts.map((g) => ({ from: g.at, to: g.at + g.long }))]);
  const laneOf = (i: number): 0 | 1 | 2 => { const l = side[i]; return !l || l.of < 2 ? 0 : l.lane === 0 ? 1 : 2; };
  if (shape.shift) mine.push({ from: shape.shift.from, to: shape.shift.to, area: 6, state: 'shift', lane: 0 });
  timed.forEach((x, i) => mine.push({ from: x.from, to: x.to, area: x.area, state: x.done ? 'done' : x.to <= minute ? 'past' : 'plan', lane: laneOf(i) }));
  ghosts.forEach((g, i) => mine.push({ from: g.at, to: g.at + g.long, area: s.items.find((x) => x.id === g.id)?.area ?? 0, state: 'ghost', lane: laneOf(timed.length + i) }));
  return mine;
}

/** The dial of a day. Sleep is always the one still to come, no further ahead than a full turn of the hand. */
export function faceOf(k: DayKey, minute: number, s: State, shown: number | null = null, ghosts: Placement[] = []): Face {
  const shape = shapeOf(k, s), day = chores(k, s, shape), sky = sun(k, s.city), rise = Math.min(shapeOf(add(k, 1), s).wake + DAY, minute + DAY);
  const hung = day.filter((c) => c.look !== 'skip'), at = spread(hung.map((c) => c.at));
  const beads = hung.map((c, i): Bead => ({ at: at[i] ?? c.at, done: kept(c.look), area: c.habit.area, row: 0 }));
  return {
    now: minute, shown, sun: sky, light: (m) => light(((m % DAY) + DAY) % DAY, sky),
    sleep: minute < shape.wake ? [shape.slept.from, shape.wake] : rise > shape.bed ? [shape.bed, rise] : null, nap: shape.nap ? [shape.nap.from, shape.nap.to] : null,
    arcs: arcsOf(k, minute, s, ghosts), beads,
    segments: day.filter((c) => c.counts || c.look === 'skip' || !c.week).sort((a, b) => RANK[a.look] - RANK[b.look] || a.at - b.at).map((c) => ({ area: c.habit.area, state: SEGMENT[c.look] })),
    reserve: reserve(k, s), moon: moon(k),
  };
}
