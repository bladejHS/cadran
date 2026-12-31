/* The one state of the app, how it is kept, how it is changed, and the way back from every change. */
import { seedOf, told, type Seed } from '../logic/catalogue.ts';
import { dayAt, minuteIn } from '../logic/rhythm.ts';
import { fresh, parse, written } from '../logic/store.ts';
import type { Placement } from '../logic/plan.ts';
import { monday, type DayKey } from '../logic/time.ts';
import type { State } from '../logic/types.ts';

export const KEY = 'cadran:v1';
const kept = (key: string): string | null => { try { return localStorage.getItem(key); } catch { return null; } };
const raw = kept(KEY);
export let state: State = parse(raw) ?? fresh();
// a copy that cannot be read is put aside, never written over
if (raw && !parse(raw)) try { localStorage.setItem(`${KEY}:damaged`, raw); } catch { /* no room for it */ }

/** A habit of the catalogue, told to this person. */
export const seedFor = (id: string | null): Seed | undefined => { const s = seedOf(id); return s && told(s, state.shiftWork); };
export const today = (): DayKey => dayAt(Date.now(), state);
export const minute = (): number => minuteIn(today(), Date.now());

/** What the screens remember while the app is open, and forget with it. */
interface Ui {
  /** The day on show in the plan, the week on show among the habits and in the review. */
  day: DayKey; week: DayKey; review: DayKey;
  /** Where the plan would put what has no hour, until it is accepted. */
  ghosts: Placement[];
  /** Rows just ticked: they keep their place for a moment, so that the eye can see what it did. */
  resting: Set<string>;
}
export const ui: Ui = { day: today(), week: monday(today()), review: monday(today()), ghosts: [], resting: new Set() };

let paint: () => void = () => {}, tell: (text: string, undo: (() => void) | null) => void = () => {}, broken: () => void = () => {};
export function setPainter(p: () => void, t: typeof tell, b: () => void): void { paint = p; tell = t; broken = b; }
export const render = () => paint();
export const toast = (text: string, undo: (() => void) | null = null) => tell(text, undo);

let saved: () => void = () => {};
/** Called after every save that worked: the subscribed calendar follows the plan from there. */
export function onSaved(f: () => void): void { saved = f; }
export function save(): boolean {
  try { localStorage.setItem(KEY, written(state)); saved(); return true; } catch { broken(); return false; }
}
/** Takes over a whole other state: a backup, an undone step, an empty start. */
export function adopt(next: State): void { state = next; save(); paint(); }

/** Changes the state, keeps it and shows it. With words, it also offers the way back. */
export function act<T>(change: () => T, said?: string | ((r: T) => string)): T {
  const before = said === undefined ? null : written(state), result = change();
  save(); paint();
  if (before !== null && said !== undefined) toast(typeof said === 'function' ? said(result) : said, () => { const old = parse(before); if (old) adopt(old); });
  // the way back still on the screen would take this change with it
  else tell('', null);
  return result;
}
export const go = (page: string) => { location.hash = `#/${page}`; };
