/* Shifts that come round again: from the days already painted, the pattern is found and carried on. */
import { add, between, type DayKey } from './time.ts';
import type { State } from './types.ts';

export interface Rota { /** Days in one turn. */ length: number; from: DayKey; last: DayKey; order: (string | null)[] }

/** The shortest turn that explains every painted day of the last weeks; null while there is too little to be sure. */
export function rota(s: Pick<State, 'shifts'>): Rota | null {
  const days = Object.keys(s.shifts).sort(), last = days.at(-1);
  if (!last) return null;
  // the pattern may have changed over the year: only the latest stretch counts, and a long holiday ends it
  let from = last;
  for (let i = days.length - 2; i >= 0; i--) { const k = days[i]; if (!k || between(k, from) > 10 || between(k, last) > 83) break; from = k; }
  const n = between(from, last) + 1, seq = Array.from({ length: n }, (_, i) => s.shifts[add(from, i)] ?? null);
  for (let length = 2; length <= 42 && n >= length + 3; length++) {
    const again = seq.slice(length);
    // five days of the same shift are the start of something longer, not a turn that never rests
    if (new Set(seq.slice(0, length)).size > 1 && again.filter(Boolean).length >= 3 && again.every((x, i) => x === seq[i])) return { length, from, last, order: seq.slice(0, length) };
  }
  return null;
}
/** The shifts the pattern gives for the days after the last painted one. */
export function carryOn(r: Rota, days: number): Record<DayKey, string> {
  const out: Record<DayKey, string> = {};
  for (let i = 1; i <= days; i++) { const k = add(r.last, i), id = r.order[between(r.from, k) % r.length]; if (id) out[k] = id; }
  return out;
}
/** Paints the turn further, where nothing is painted yet. False when there is no turn to be seen. */
export function extend(s: Pick<State, 'shifts'>, days = 91): boolean {
  const r = rota(s);
  if (r) for (const [k, id] of Object.entries(carryOn(r, days))) s.shifts[k] ??= id;
  return r !== null;
}
/** Whether the shifts are painted as far as that day: after the last one, an empty day is not a free one, only one not known yet. */
export const reaches = (k: DayKey, s: Pick<State, 'shifts'>) => Object.keys(s.shifts).some((d) => d >= k);
