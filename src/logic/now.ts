/* What the first page says about a minute: what is on, how long it lasts, and what would fit in the time that is free. */
import { asks, goalOn, kept, look, markOf } from './habits.ts';
import { likely, slots, topsOf, waiting, type Slot } from './plan.ts';
import { hourOf, shapeOf } from './rhythm.ts';
import { add, clock, DAY, span, type DayKey } from './time.ts';
import type { State } from './types.ts';

export type Fit = { type: 'item'; id: string; name: string; long: number } | { type: 'habit'; id: string; name: string; long: number };
export interface Reading { head: string; sub: string; /** What the play button beside it would start. */ go: Fit | null; /** What stands under the hand, to be opened with a tap. */ on: Slot | null }

const q = (name: string) => `„${name}”`;

/** The first thing that fits in the free minutes: what matters today, what has no hour, a habit that is due, what waits. */
export function fits(k: DayKey, minute: number, free: number, s: State): Fit | null {
  const item = (x: Slot | null | undefined): Fit | null => {
    if (!x || x.done || x.at !== null) return null;
    const long = likely(x, s);
    return long <= free ? { type: 'item', id: x.item.id, name: x.item.name, long } : null;
  };
  for (const x of [...topsOf(k, s), ...slots(k, s)]) { const f = item(x); if (f) return f; }
  const shape = shapeOf(k, s);
  for (const h of s.habits) {
    if (h.kind !== 'time' || h.seed === 'pui' || !asks(h, k, s) || kept(look(h, k, s)) || look(h, k, s) === 'skip' || hourOf(h, shape) > minute + 60) continue;
    const long = goalOn(h, k) - (markOf(h, k, s)?.v ?? 0);
    if (long > 0 && long <= free) return { type: 'habit', id: h.id, name: h.name, long };
  }
  const w = waiting(s).filter((i) => i.long <= free).sort((a, b) => b.moved - a.moved || b.long - a.long)[0];
  return w ? { type: 'item', id: w.id, name: w.name, long: w.long } : null;
}

/** `live`: the minute is now, and not one looked at with the finger. */
export function reading(k: DayKey, minute: number, s: State, live: boolean): Reading {
  const shape = shapeOf(k, s), none = { go: null, on: null };
  // whoever said they are up is not told to sleep on
  if (minute < shape.wake - 10 && !(live && (s.woke[k] ?? Infinity) <= minute + 30)) return { ...none, head: 'Somn', sub: live ? `Trezire la ${clock(shape.wake)}, peste ${span(shape.wake - minute)}` : `Până la ${clock(shape.wake)}` };
  const timed = slots(k, s).filter((x) => x.at !== null), on = timed.find((x) => x.at !== null && x.at <= minute && x.at + x.long > minute && (!live || !x.done)) ?? null;
  if (on && on.at !== null) {
    const end = on.at + on.long;
    return live ? { head: on.item.name, sub: `Până la ${clock(end)}, încă ${span(end - minute)}`, go: { type: 'item', id: on.item.id, name: on.item.name, long: Math.max(5, Math.round(end - minute)) }, on }
      : { head: on.item.name, sub: `${clock(on.at)}–${clock(end)}${on.done ? ', făcut' : ''}`, go: null, on };
  }
  if (minute >= shape.bed) {
    const next = shapeOf(add(k, 1), s).wake + DAY;
    return { ...none, head: live ? 'E ora de somn' : 'Somn', sub: live ? `Trezire la ${clock(next)}, peste ${span(next - minute)}` : `Până la ${clock(next)}` };
  }
  if (shape.nap && minute >= shape.nap.from && minute < shape.nap.to) return { ...none, head: 'Pui de somn', sub: `Până la ${clock(shape.nap.to)}, înaintea turei` };
  const next = timed.find((x) => x.at !== null && x.at > minute && !x.done), nextAt = next?.at ?? Infinity;
  if (shape.shift && minute >= shape.shift.from && minute < shape.shift.to) {
    return { ...none, head: `În tură până la ${clock(shape.shift.to)}`, sub: nextAt < shape.shift.to ? `Urmează ${q(next?.item.name ?? '')}, la ${clock(nextAt)}` : live ? `Mai sunt ${span(shape.shift.to - minute)}` : `${shape.shift.name}, de la ${clock(shape.shift.from)}` };
  }
  const shiftAt = shape.shift && shape.shift.from > minute ? shape.shift.from : Infinity, napAt = shape.nap && shape.nap.from > minute ? shape.nap.from : Infinity, until = Math.min(nextAt, shiftAt, napAt, shape.bed);
  const then = until === nextAt ? `Apoi ${q(next?.item.name ?? '')}, ${span(next?.long ?? 0)}` : until === shiftAt ? 'Apoi începe tura' : until === napAt ? 'Apoi puiul de somn' : 'Apoi e ora de somn';
  // the hour before sleep, which after a night shift is the way home, is not for one more thing
  if (live && until === shape.bed && shape.bed - minute <= 60) return { ...none, head: `Culcare la ${clock(shape.bed)}`, sub: `Peste ${span(shape.bed - minute)}. Acum nu mai începi nimic nou.` };
  const free = until - minute, go = live && free >= 10 ? fits(k, minute, free - 5, s) : null;
  return { head: `Liber până la ${clock(until)}`, sub: go ? `Încape ${q(go.name)}, ${span(go.long)}` : live && free < 90 ? `${then}, peste ${span(free)}` : then, go, on: null };
}
