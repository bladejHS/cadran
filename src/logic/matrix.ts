/* Urgent and important: four boxes for the things that do not repeat. We tend to pick the urgent over the important even
   when the important brings more, so the boxes are filled by hand, with a moment of thought. */
import type { DayKey } from './time.ts';
import type { Box, Item, State } from './types.ts';

export const BOXES: { name: string; line: string; act: string }[] = [
  { name: 'Fă acum', line: 'Urgent și important', act: 'Acum' },
  { name: 'Programează', line: 'Important, dar nu urgent', act: 'Programez' },
  { name: 'Scurtează', line: 'Urgent, dar nu important', act: 'Scurtez' },
  { name: 'Renunță', line: 'Nici urgent, nici important', act: 'Renunț' },
];
export const BOX_ORDER: Box[] = [0, 1, 2, 3];
export const MATRIX_SOURCE: [string, string] = ['Zhu și colab., Journal of Consumer Research, 2018', 'https://doi.org/10.1093/jcr/ucy008'];

/** Things that can still be done once and for all. */
export const openOnce = (s: State): Item[] => s.items.filter((i) => !i.repeat && !i.done);
export const inBox = (box: Box, s: State): Item[] => openOnce(s).filter((i) => i.box === box).sort(soonest);
export const unsorted = (s: State): Item[] => openOnce(s).filter((i) => i.box === undefined).sort(soonest);
/** Dated things first, by their day; the ones without a day after. */
function soonest(a: Item, b: Item): number { return (a.day ?? '9999').localeCompare(b.day ?? '9999') || (a.at ?? 9999) - (b.at ?? 9999); }

export function setBox(i: Item, box: Box | null): void { if (box === null || i.box === box) delete i.box; else i.box = box; }
/** What the box of a thing would likely be, said as a hint: due by tomorrow is urgent, chosen as one of the three is important. */
export function hintOf(i: Item, today: DayKey, tomorrow: DayKey, s: State): Box {
  const urgent = i.day !== null && i.day <= tomorrow, important = Object.entries(s.tops).some(([k, list]) => k >= today && list.includes(i.id));
  return urgent ? (important ? 0 : 2) : important ? 1 : 3;
}
