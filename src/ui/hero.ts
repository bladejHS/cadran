/* The words at the top of the first page. */
import { DAY } from '../logic/time.ts';

/** Good morning, good day, good evening: after the hour of the clock, not of the shift. */
export function greeting(minute: number): string {
  const h = Math.floor((((minute % DAY) + DAY) % DAY) / 60);
  return h >= 5 && h < 12 ? 'Bună dimineața' : h >= 12 && h < 18 ? 'Bună ziua' : 'Bună seara';
}
