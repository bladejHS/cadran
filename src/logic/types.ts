/* What the app remembers. */
import type { Theme } from './themes.ts';
import type { DayKey } from './time.ts';

/** Work, movement, home, people, mind, rest: the order of the colours of every theme. */
export type Area = 0 | 1 | 2 | 3 | 4 | 5;
export const AREAS = ['Muncă', 'Mișcare', 'Casă', 'Oameni', 'Minte', 'Odihnă'] as const;
export const isArea = (v: unknown): v is Area => v === 0 || v === 1 || v === 2 || v === 3 || v === 4 || v === 5;

export const AIMS = ['energie', 'minte', 'corp', 'liniste', 'timp'] as const;
export type Aim = (typeof AIMS)[number];

export type Kind = 'check' | 'count' | 'time';
export const MOMENTS = ['wake', 'morning', 'noon', 'afternoon', 'evening', 'bed'] as const;
export type Moment = (typeof MOMENTS)[number];
/** `week`: so many times in a week, on any day. `night`: only before a night shift. `free`: only on days without one. */
export type Rhythm = { type: 'daily' } | { type: 'days'; days: number[] } | { type: 'week'; times: number } | { type: 'night' } | { type: 'free' };

export interface Habit {
  id: string;
  /** Its place in the catalogue, or null for one made by hand. */
  seed: string | null;
  name: string; area: Area; kind: Kind; unit: string;
  /** What it asks for, from which day on. The last one holds. */
  goals: [DayKey, number][];
  small: string; cue: string;
  moment: Moment;
  /** A fixed hour, when the moment of the day is not enough. */
  at: number | null;
  /** So many minutes before going to sleep, for what is counted back from it. */
  ahead: number | null;
  rhythm: Rhythm;
  avoid: boolean;
  since: DayKey; until: DayKey | null;
  paused: [DayKey, DayKey | null][];
}
/** `small`: the short version, on a hard day. `skip`: left out on purpose, it counts neither way. `slip`: said to be missed. */
export interface Mark { v: number; s?: 'small' | 'skip' | 'slip'; at?: number }

export interface ShiftType { id: string; name: string; short: string; from: number; to: number }

export type Repeat = { type: 'days'; days: number[] } | { type: 'every'; n: number } | { type: 'month' };
export interface Change { done?: true; gone?: true; at?: number; long?: number }
export interface Item {
  id: string; name: string; area: Area;
  /** Null while it waits in the list, with no day. */
  day: DayKey | null;
  at: number | null; long: number;
  repeat: Repeat | null; until: DayKey | null;
  done: boolean;
  /** For one that repeats: what happened on a certain day. */
  over: Record<DayKey, Change>;
  /** Where the work stopped, written when a session is cut short. */
  resume: string;
  moved: number;
  /** How long it was thought to take, once the plan has made it longer or shorter from what was learned. */
  guess?: number;
  /** Its box in the matrix of urgent and important: do now, plan, make short, let go. */
  box?: Box;
  /** Minutes before it that the phone's calendar rings; null rings never, missing means ten. */
  remind?: number | null;
}
export type Box = 0 | 1 | 2 | 3;
export const isBox = (v: unknown): v is Box => v === 0 || v === 1 || v === 2 || v === 3;
export interface Session { day: DayKey; start: number; minutes: number; asked: number; item: string | null; habit: string | null; name: string; area: Area }
export interface Closing { at: number; good: string; done: number; due: number }

/** A milestone of a goal. */
export interface Step { id: string; name: string; due: DayKey | null; done: DayKey | null }
/** A number that walks towards a target: lei put aside, pages, steps a day. */
export interface Measure { unit: string; from: number; to: number; log: [DayKey, number][] }
/** Wish, outcome, obstacle, plan. */
export interface Woop { wish: string; outcome: string; obstacle: string; plan: string }
export interface Goal {
  id: string; name: string; area: Area;
  /** Its template in the library, or null for one made by hand. */
  seed: string | null;
  why: string;
  since: DayKey; due: DayKey | null;
  measure: Measure | null;
  steps: Step[];
  /** Habits that carry it. */
  habits: string[];
  woop: Woop | null;
  done: DayKey | null;
  /** Put away, with its history kept. */
  shelved: boolean;
}
/** "If this happens, then I do that." */
export interface Plan { id: string; when: string; then: string; goal: string | null; at: number }
/** What a day felt like, written in the journal. */
export interface Entry { mood: number | null; energy: number | null; text: string; at: number }
export interface Note { id: string; text: string; pinned: boolean; area: Area | null; at: number; edited: number }

export interface State {
  born: DayKey | null;
  theme: Theme;
  wake: number; need: number; prep: number;
  shiftWork: boolean; shiftTypes: ShiftType[]; shifts: Record<DayKey, string>;
  /** Shifts after which a whole day is too much: on them the short version of a habit is what is asked for. */
  easy: string[];
  city: number;
  aims: Aim[];
  habits: Habit[];
  /** Habits of the catalogue that wait for their turn. */
  queue: string[];
  log: Record<DayKey, Record<string, Mark>>;
  woke: Record<DayKey, number>;
  items: Item[];
  /** The three things that matter on a day. */
  tops: Record<DayKey, string[]>;
  sessions: Session[];
  closed: Record<DayKey, Closing>;
  /** Advice already answered or put away, with its day. */
  said: Record<string, DayKey>;
  goals: Goal[];
  plans: Plan[];
  journal: Record<DayKey, Entry>;
  notes: Note[];
  /** The calendar the phone subscribes to: its secret code and whether the habits ring too. */
  cal?: { key: string; habits: boolean };
}
