/* Days, minutes and how they are said in Romanian. A day is a key such as 2026-12-26; a minute counts from the midnight
   of its day and may pass 1440 when an evening runs into the next date. */
export type DayKey = string;
export const DAY = 1440;

const two = (n: number) => String(n).padStart(2, '0');
export const keyOf = (d: Date): DayKey => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
/** Noon of the day, so that the change to summer time never moves it. */
export function dateOf(k: DayKey): Date {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1, 12);
}
export const isKey = (v: unknown): v is DayKey => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && keyOf(dateOf(v)) === v;
export function add(k: DayKey, n: number): DayKey { const d = dateOf(k); d.setDate(d.getDate() + n); return keyOf(d); }
export const between = (a: DayKey, b: DayKey) => Math.round((dateOf(b).getTime() - dateOf(a).getTime()) / 864e5);
/** 0 is Monday. */
export const weekday = (k: DayKey) => (dateOf(k).getDay() + 6) % 7;
export const monday = (k: DayKey) => add(k, -weekday(k));
export const weekFrom = (k: DayKey): DayKey[] => Array.from({ length: 7 }, (_, i) => add(monday(k), i));
export const minuteOf = (d: Date) => d.getHours() * 60 + d.getMinutes();

export const DAYS = ['luni', 'marți', 'miercuri', 'joi', 'vineri', 'sâmbătă', 'duminică'] as const;
export const DAY_LETTERS = ['L', 'Ma', 'Mi', 'J', 'V', 'S', 'D'] as const;
export const MONTHS = ['ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie', 'iulie', 'august', 'septembrie', 'octombrie', 'noiembrie', 'decembrie'] as const;
export const dayName = (k: DayKey) => DAYS[weekday(k)] ?? '';
export const monthName = (k: DayKey) => MONTHS[dateOf(k).getMonth()] ?? '';
export const shortDate = (k: DayKey) => `${dateOf(k).getDate()} ${monthName(k)}`;
export const longDate = (k: DayKey) => `${dayName(k)}, ${shortDate(k)}`;
export const upper = (s: string) => s.charAt(0).toLocaleUpperCase('ro') + s.slice(1);
/** How a person would name the day, seen from today. */
export function near(k: DayKey, today: DayKey): string {
  const n = between(today, k);
  if (n === 0) return 'azi';
  if (n === 1) return 'mâine';
  if (n === 2) return 'poimâine';
  if (n === -1) return 'ieri';
  return n > 0 && n < 7 ? dayName(k) : shortDate(k);
}

export const wrap = (m: number) => ((Math.round(m) % DAY) + DAY) % DAY;
export const clock = (m: number) => { const t = wrap(m); return `${two(Math.floor(t / 60))}:${two(t % 60)}`; };
export function span(m: number): string {
  const all = Math.max(0, Math.round(m)), h = Math.floor(all / 60), rest = all % 60;
  if (!h) return `${rest} min`;
  return rest ? `${h} h ${rest} min` : `${h} h`;
}
/** 1 zi, 5 zile, 20 de zile, 101 zile. */
export function count(n: number, one: string, many: string): string {
  const said = n.toLocaleString('ro-RO');
  if (n === 1) return `${said} ${one}`;
  const last = Math.abs(n) % 100;
  return n === 0 || (last >= 1 && last <= 19) ? `${said} ${many}` : `${said} de ${many}`;
}
export const num = (n: number) => n.toLocaleString('ro-RO', { maximumFractionDigits: 1, useGrouping: true });
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
