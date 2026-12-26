/* Sunrise, sunset and the moon, worked out on the phone. */
import { dateOf, type DayKey } from './time.ts';

export const CITIES: [string, number, number][] = [
  ['București', 44.43, 26.1], ['Cluj-Napoca', 46.77, 23.6], ['Iași', 47.16, 27.59], ['Timișoara', 45.75, 21.23], ['Constanța', 44.18, 28.65],
  ['Craiova', 44.32, 23.8], ['Brașov', 45.65, 25.6], ['Oradea', 47.05, 21.92], ['Galați', 45.44, 28.05], ['Sibiu', 45.8, 24.15],
];
const rad = Math.PI / 180;

/** Minutes of the local clock at which the sun rises and sets. */
export function sun(k: DayKey, city: number): [number, number] {
  const [, lat, lon] = CITIES[city] ?? ['', 44.43, 26.1], date = dateOf(k), start = new Date(date.getFullYear(), 0, 0, 12);
  const n = Math.round((date.getTime() - start.getTime()) / 864e5), g = ((2 * Math.PI) / 365) * (n - 0.5);
  const equation = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const tilt = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const half = Math.acos(Math.min(1, Math.max(-1, Math.cos(90.833 * rad) / (Math.cos(lat * rad) * Math.cos(tilt)) - Math.tan(lat * rad) * Math.tan(tilt)))) / rad;
  const noon = 720 - 4 * lon - equation - date.getTimezoneOffset();
  return [Math.round(noon - half * 4), Math.round(noon + half * 4)];
}
/** 0 and 1 are the new moon, 0.5 the full one. */
export function moon(k: DayKey): number {
  const days = (dateOf(k).getTime() - Date.UTC(2000, 0, 6, 18, 14)) / 864e5, age = days / 29.530588853;
  return age - Math.floor(age);
}
export const moonName = (p: number) => (p < 0.03 || p > 0.97 ? 'lună nouă' : p < 0.22 ? 'lună în creștere' : p < 0.28 ? 'primul pătrar' : p < 0.47 ? 'lună în creștere' : p < 0.53 ? 'lună plină' : p < 0.72 ? 'lună în descreștere' : p < 0.78 ? 'ultimul pătrar' : 'lună în descreștere');

const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** How bright and how golden the light is at a minute of the day. */
export function light(minute: number, [rise, set]: [number, number]): { day: number; gold: number } {
  const day = smooth(rise - 45, rise + 50, minute) * (1 - smooth(set - 50, set + 45, minute));
  const near = Math.max(1 - Math.abs(minute - (rise + 20)) / 75, 1 - Math.abs(minute - (set - 20)) / 75, 0);
  return { day, gold: near * near };
}
