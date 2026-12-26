/* Loading, saving and the copy on file. Whatever comes from outside is rebuilt field by field, so that a broken or foreign
   file can never put something in the app that the app cannot show. */
import { DIALS } from '../dial/themes.ts';
import { DAY, isKey, type DayKey } from './time.ts';
import { AIMS, isArea, MOMENTS, type Area, type Change, type Closing, type Habit, type Item, type Mark, type Repeat, type Rhythm, type Session, type ShiftType, type State } from './types.ts';

/** The usual ways of working in shifts: three of eight hours, a long day and a long night, the same hours every day. */
export const THREE: ShiftType[] = [
  { id: 's1', name: 'Schimbul 1', short: '1', from: 360, to: 840 },
  { id: 's2', name: 'Schimbul 2', short: '2', from: 840, to: 1320 },
  { id: 's3', name: 'Schimbul 3', short: '3', from: 1320, to: 360 },
];
export const LONG: ShiftType[] = [
  { id: 'z', name: 'Tură de zi', short: 'Z', from: 480, to: 1200 },
  { id: 'n', name: 'Tură de noapte', short: 'N', from: 1200, to: 480 },
];
export const FIXED: ShiftType[] = [{ id: 'p', name: 'Program', short: 'P', from: 480, to: 960 }];
export const nights = (types: ShiftType[]): string[] => types.filter((t) => t.to <= t.from).map((t) => t.id);

export const fresh = (): State => ({
  born: null, dial: 'smarald', wake: 420, need: 480, prep: 75, shiftWork: false, shiftTypes: THREE.map((t) => ({ ...t })), shifts: {}, easy: nights(THREE), city: 0,
  aims: [], habits: [], queue: [], log: {}, woke: {}, items: [], tops: {}, sessions: [], closed: {}, said: {}, opening: 'daily',
});

type Bag = Record<string, unknown>;
const isBag = (v: unknown): v is Bag => typeof v === 'object' && v !== null && !Array.isArray(v);
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const text = (v: unknown, max = 200): string => (typeof v === 'string' ? v.slice(0, max) : '');
const number = (v: unknown, lo: number, hi: number, or: number): number => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : or);
const minute = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? Math.round(Math.min(DAY - 1, Math.max(0, v))) : null);
const oneOf = <T extends string>(v: unknown, all: readonly T[], or: T): T => all.find((x) => x === v) ?? or;
const day = (v: unknown): DayKey | null => (isKey(v) ? v : null);
const area = (v: unknown): Area => (isArea(v) ? v : 0);
const weekdays = (v: unknown): number[] => [...new Set(list(v).filter((d): d is number => typeof d === 'number' && Number.isInteger(d) && d >= 0 && d < 7))].sort((a, b) => a - b);
function byDay<T>(v: unknown, read: (x: unknown) => T | null): Record<DayKey, T> {
  const out: Record<DayKey, T> = {};
  if (isBag(v)) for (const [k, x] of Object.entries(v)) { const kept = isKey(k) ? read(x) : null; if (kept !== null) out[k] = kept; }
  return out;
}

function rhythm(v: unknown): Rhythm {
  if (!isBag(v)) return { type: 'daily' };
  if (v['type'] === 'days') { const days = weekdays(v['days']); return days.length && days.length < 7 ? { type: 'days', days } : { type: 'daily' }; }
  if (v['type'] === 'week') return { type: 'week', times: Math.round(number(v['times'], 1, 7, 3)) };
  if (v['type'] === 'night') return { type: 'night' };
  if (v['type'] === 'free') return { type: 'free' };
  return { type: 'daily' };
}
function habit(v: unknown): Habit | null {
  if (!isBag(v)) return null;
  const id = text(v['id'], 40), name = text(v['name'], 60).trim(), since = day(v['since']);
  if (!id || !name || !since) return null;
  const goals = list(v['goals']).flatMap((g): [DayKey, number][] => { const [from, n] = list(g), k = day(from); return k ? [[k, number(n, 1, 100000, 1)]] : []; }).sort((a, b) => a[0].localeCompare(b[0]));
  const paused = list(v['paused']).flatMap((p): [DayKey, DayKey | null][] => { const [from, to] = list(p), k = day(from); return k ? [[k, day(to)]] : []; });
  return {
    id, seed: text(v['seed'], 40) || null, name, area: area(v['area']), kind: oneOf(v['kind'], ['check', 'count', 'time'], 'check'), unit: text(v['unit'], 20),
    goals: goals.length ? goals : [[since, 1]], small: text(v['small'], 120), cue: text(v['cue'], 120), moment: oneOf(v['moment'], MOMENTS, 'evening'), at: minute(v['at']), ahead: typeof v['ahead'] === 'number' ? Math.round(number(v['ahead'], 5, 900, 60)) : null,
    rhythm: rhythm(v['rhythm']), avoid: v['avoid'] === true, since, until: day(v['until']), paused,
  };
}
function mark(v: unknown): Mark | null {
  if (!isBag(v)) return null;
  const s = v['s'], out: Mark = { v: number(v['v'], 0, 1000000, 0) }, at = v['at'];
  if (s === 'small' || s === 'skip' || s === 'slip') out.s = s;
  if (typeof at === 'number') out.at = number(at, 0, DAY * 2, 0);
  return out;
}
function repeat(v: unknown): Repeat | null {
  if (!isBag(v)) return null;
  if (v['type'] === 'days') { const days = weekdays(v['days']); return days.length ? { type: 'days', days } : null; }
  if (v['type'] === 'every') return { type: 'every', n: Math.round(number(v['n'], 1, 365, 1)) };
  return v['type'] === 'month' ? { type: 'month' } : null;
}
function change(v: unknown): Change | null {
  if (!isBag(v)) return null;
  const out: Change = {}, at = minute(v['at']);
  if (v['done'] === true) out.done = true;
  if (v['gone'] === true) out.gone = true;
  if (at !== null) out.at = at;
  if (typeof v['long'] === 'number') out.long = number(v['long'], 5, DAY, 30);
  return out;
}
function item(v: unknown): Item | null {
  if (!isBag(v)) return null;
  const id = text(v['id'], 40), name = text(v['name'], 120).trim();
  if (!id || !name) return null;
  const on = day(v['day']), guess = v['guess'];
  return {
    id, name, area: area(v['area']), day: on, at: on ? minute(v['at']) : null, long: Math.round(number(v['long'], 5, DAY, 30)), repeat: on ? repeat(v['repeat']) : null, until: day(v['until']),
    done: v['done'] === true, over: byDay(v['over'], change), resume: text(v['resume'], 200), moved: Math.round(number(v['moved'], 0, 999, 0)),
    ...(typeof guess === 'number' ? { guess: Math.round(number(guess, 5, DAY, 30)) } : {}),
  };
}
function session(v: unknown): Session | null {
  if (!isBag(v)) return null;
  const on = day(v['day']), minutes = number(v['minutes'], 0, DAY, 0);
  if (!on || minutes <= 0) return null;
  return { day: on, start: number(v['start'], 0, 1e14, 0), minutes, asked: number(v['asked'], 0, DAY, 0), item: text(v['item'], 40) || null, habit: text(v['habit'], 40) || null, name: text(v['name'], 120), area: area(v['area']) };
}
function closing(v: unknown): Closing | null {
  return isBag(v) ? { at: number(v['at'], 0, 1e14, 0), good: text(v['good'], 400), done: number(v['done'], 0, 99, 0), due: number(v['due'], 0, 99, 0) } : null;
}
function shiftType(v: unknown): ShiftType | null {
  if (!isBag(v)) return null;
  const id = text(v['id'], 20), from = minute(v['from']), to = minute(v['to']);
  return id && from !== null && to !== null && from !== to ? { id, name: text(v['name'], 30) || 'Tură', short: text(v['short'], 3) || 'T', from, to } : null;
}
const present = <T>(v: T | null): v is T => v !== null;

/** Rebuilds a state from anything; null when it is not one of ours. */
export function read(v: unknown): State | null {
  if (!isBag(v) || v['app'] !== 'cadran' || !Array.isArray(v['habits'])) return null;
  const base = fresh(), types = list(v['shiftTypes']).map(shiftType).filter(present), habits = list(v['habits']).map(habit).filter(present), items = list(v['items']).map(item).filter(present);
  const known = new Set(items.map((i) => i.id));
  return {
    born: day(v['born']), dial: oneOf(v['dial'], DIALS, base.dial), wake: minute(v['wake']) ?? base.wake, need: Math.round(number(v['need'], 300, 660, base.need)), prep: Math.round(number(v['prep'], 15, 240, base.prep)),
    shiftWork: v['shiftWork'] === true, shiftTypes: types.length ? types : base.shiftTypes, shifts: byDay(v['shifts'], (x) => (typeof x === 'string' && x ? x : null)),
    easy: Array.isArray(v['easy']) ? list(v['easy']).filter((x): x is string => typeof x === 'string') : nights(types.length ? types : base.shiftTypes), city: Math.round(number(v['city'], 0, 99, 0)),
    aims: AIMS.filter((a) => list(v['aims']).includes(a)), habits, queue: list(v['queue']).filter((q): q is string => typeof q === 'string').slice(0, 60),
    log: byDay(v['log'], (x) => { if (!isBag(x)) return null; const out: Record<string, Mark> = {}; for (const [id, m] of Object.entries(x)) { const kept = mark(m); if (kept) out[id] = kept; } return out; }),
    woke: byDay(v['woke'], minute), items, tops: byDay(v['tops'], (x) => list(x).filter((id): id is string => typeof id === 'string' && known.has(id)).slice(0, 3)),
    sessions: list(v['sessions']).map(session).filter(present), closed: byDay(v['closed'], closing),
    said: isBag(v['said']) ? Object.fromEntries(Object.entries(v['said']).filter((e): e is [string, DayKey] => isKey(e[1]))) : {}, opening: oneOf(v['opening'], ['daily', 'always', 'off'], 'daily'),
  };
}
export const written = (s: State): string => JSON.stringify({ app: 'cadran', ...s });
export function parse(raw: string | null): State | null { if (!raw) return null; try { const v: unknown = JSON.parse(raw); return read(v); } catch { return null; } }
let last = 0;
/** Short names that never repeat, even when two things are made in the same instant. */
export function newId(now = Date.now()): string { last = Math.max(now, last + 1); return last.toString(36); }
