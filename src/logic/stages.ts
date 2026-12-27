/* The step a habit stands on, from its own marks: starting, keeping the rhythm, growing, settled. Each step says what
   to do on it and when the next one comes. */
import { seedOf } from './catalogue.ts';
import { tune } from './coach.ts';
import { rate, strength } from './habits.ts';
import { add, between, type DayKey } from './time.ts';
import type { Habit, State } from './types.ts';

export const STAGES = ['Pornire', 'Ritm', 'Creștere', 'Automat'] as const;
export interface Standing {
  at: 0 | 1 | 2 | 3;
  /** What to do now. */
  now: string;
  /** What brings the next step. */
  next: string;
  /** Missed most days lately: the advice is to step back. */
  back: boolean;
}

export function standing(h: Habit, today: DayKey, s: State): Standing {
  const firm = strength(h, today, s), days = between(h.since, today) + 1, last = rate(h, add(today, -14), add(today, -1), today, s);
  const seed = seedOf(h.seed), grows = !!seed?.step && !!seed.top, t = tune(h, today, s);
  // two weeks with at least four days that asked for it, and fewer than four in ten kept
  const back = days > 14 && last.due >= 4 && last.done / last.due < 0.4;
  if (back) return { at: firm >= 0.35 ? 1 : 0, now: `Iese rar în ultimele două săptămâni. Fă doar varianta scurtă: ${h.small.charAt(0).toLocaleLowerCase('ro')}${h.small.slice(1)}.`, next: 'Când o ții două săptămâni la rând, revii la ținta întreagă.', back };
  if (days >= 60 && firm >= 0.8) return { at: 3, now: 'S-a așezat: îl faci aproape fără să te gândești.', next: 'E loc pentru încă un obicei.', back };
  if (firm >= 0.6) return { at: 2, now: grows ? (t?.up ? 'Îl ții aproape zilnic: e momentul să urci ținta cu un pas.' : 'Ții ritmul. Ținta urcă un pas când o atingi șase zile din șapte.') : 'Ții ritmul. Leagă-l și mai strâns de semnalul lui, la aceeași oră.', next: 'Devine automat în vreo două luni, cu diferențe mari de la om la om.', back };
  if (days >= 14 && firm >= 0.35) return { at: 1, now: 'În zilele grele ajunge varianta scurtă. O zi ratată nu strică nimic, două la rând încep să se simtă.', next: 'Treapta următoare vine când îl ții șase zile din șapte.', back };
  return { at: 0, now: h.cue ? `Leagă-l de semnalul lui: ${h.cue.charAt(0).toLocaleLowerCase('ro')}${h.cue.slice(1)}.` : 'Leagă-l de ceva ce faci deja, la aceeași oră.', next: 'Treapta următoare vine după vreo două săptămâni ținute aproape zilnic.', back };
}
