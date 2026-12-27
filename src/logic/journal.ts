/* The journal: how the day felt, how much energy there was, and a few lines about it. The question of the day only
   helps the writing start. */
import { tick } from './acts.ts';
import { alive, isPaused, look } from './habits.ts';
import { add, between, type DayKey } from './time.ts';
import type { Entry, State } from './types.ts';

export const MOODS = ['Greu', 'Slab', 'Așa și așa', 'Bine', 'Foarte bine'] as const;
export const ENERGY = ['Deloc', 'Puțină', 'Potrivită', 'Bună', 'Multă'] as const;
/** Long enough to count as writing about the day, for the habit that asks for it. */
export const WRITTEN = 280;

export const PROMPTS = [
  'Ce te-a apăsat azi și ce simți când te gândești la asta?',
  'Ce a mers bine azi și de ce crezi că a mers?',
  'Pe cine ai vrea să-l suni săptămâna asta și ce i-ai spune?',
  'Ce ai amânat de mult și care ar fi primul pas de zece minute?',
  'Ce te-a obosit azi? Ce te-a încărcat?',
  'Pentru ce trei lucruri ești recunoscător azi?',
  'Ce ai învățat azi, chiar și ceva mic?',
  'Ce ai face mâine altfel decât azi?',
  'Ce gând s-a tot întors azi? Scrie-l până la capăt.',
  'Unde ai fost cel mai atent azi și unde ai fost împrăștiat?',
  'Ce ai făcut azi pentru omul care vrei să fii peste un an?',
  'Ce situație grea vine săptămâna asta și ce plan ai pentru ea?',
  'Ce ți-a spus cineva azi și a rămas cu tine?',
  'Când te-ai simțit liniștit azi? Ce făceai atunci?',
  'Ce poți lăsa pe mâine fără nicio pagubă?',
  'Ce ai spune unui prieten care ar avea ziua ta de azi?',
  'Ce obicei ți-a fost cel mai greu azi și ce l-ar face mai ușor?',
  'Ce ai realizat săptămâna asta, chiar dacă pare mărunt?',
  'De ce ai nevoie mai mult în zilele următoare: odihnă, oameni sau liniște?',
  'Ce te-a făcut să râzi azi?',
] as const;
/** The same question all day, another one tomorrow. */
export const promptOf = (k: DayKey): string => PROMPTS[((between('2026-01-01', k) % PROMPTS.length) + PROMPTS.length) % PROMPTS.length] ?? PROMPTS[0];

/** Changes the page of a day. An empty page goes away. The habit of writing ticks itself once the page holds a few lines. */
export function write(k: DayKey, part: Partial<Pick<Entry, 'mood' | 'energy' | 'text'>>, s: State, now: number, minute?: number): Entry | null {
  const old = s.journal[k], next: Entry = { mood: old?.mood ?? null, energy: old?.energy ?? null, text: old?.text ?? '', ...part, at: now };
  next.text = next.text.slice(0, 6000);
  if (next.mood === null && next.energy === null && !next.text.trim()) { delete s.journal[k]; return null; }
  s.journal[k] = next;
  if (next.text.trim().length >= WRITTEN) {
    for (const h of s.habits) {
      const l = h.seed === 'scris' && alive(h, k) && !isPaused(h, k) ? look(h, k, s) : null;
      if (l === 'open' || l === 'part') tick(h, k, s, minute);
    }
  }
  return next;
}
/** The pages written, the latest first. */
export const pages = (s: State): [DayKey, Entry][] => Object.entries(s.journal).sort((a, b) => b[0].localeCompare(a[0]));
/** The mood of each of the last `n` days up to `to`, oldest first; null where nothing was said. */
export const moods = (to: DayKey, n: number, s: State): { day: DayKey; mood: number | null; energy: number | null }[] =>
  Array.from({ length: n }, (_, i) => { const day = add(to, i - n + 1), e = s.journal[day]; return { day, mood: e?.mood ?? null, energy: e?.energy ?? null }; });
/** The mean of the moods said in those days, or null. */
export function meanMood(to: DayKey, n: number, s: State): number | null {
  const said = moods(to, n, s).flatMap((x) => (x.mood === null ? [] : [x.mood]));
  return said.length ? said.reduce((a, b) => a + b, 0) / said.length : null;
}
/** Days in a row with something written, up to today or yesterday. */
export function writtenRun(today: DayKey, s: State): number {
  let k = s.journal[today] ? today : add(today, -1), n = 0;
  while (s.journal[k]) { n++; k = add(k, -1); }
  return n;
}
