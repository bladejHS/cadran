/* The small pieces the screens are made of. */
import { angleOf } from '../dial/stage.ts';
import { arcsOf } from '../logic/face.ts';
import { kept, type Look } from '../logic/habits.ts';
import { shapeOf } from '../logic/rhythm.ts';
import { add, DAY, dateOf, type DayKey } from '../logic/time.ts';
import type { Area, State } from '../logic/types.ts';
import { esc } from './dom.ts';

const icon = (path: string) => `<svg viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`;
export const ICON = {
  gear: icon('<circle cx="12" cy="12" r="3.1"/><path d="M12 3.2v2.6M12 18.2v2.6M3.2 12h2.6M18.2 12h2.6M5.8 5.8l1.8 1.8M16.4 16.4l1.8 1.8M18.2 5.8l-1.8 1.8M7.6 16.4l-1.8 1.8"/><circle cx="12" cy="12" r="6.4"/>'),
  left: icon('<path d="M14.5 5.5 8 12l6.5 6.5"/>'), right: icon('<path d="M9.5 5.5 16 12l-6.5 6.5"/>'), close: icon('<path d="m6.5 6.5 11 11M17.5 6.5l-11 11"/>'),
  play: icon('<path class="solid" d="M8.2 5.6v12.8a.7.7 0 0 0 1.07.6l10-6.4a.7.7 0 0 0 0-1.2l-10-6.4a.7.7 0 0 0-1.07.6z"/>'),
  check: icon('<path d="m6 12.6 4 4L18 8"/>'), down: icon('<path d="M5.5 9.5 12 16l6.5-6.5"/>'), calendar: icon('<path d="M5 6.5h14v12.5H5zM5 10.5h14M8.5 4v4M15.5 4v4"/>'),
  minus: icon('<path d="M6 12h12"/>'), plus: icon('<path d="M12 6v12M6 12h12"/>'), top: icon('<path class="solid" d="M12 17.5 5.6 7.4h12.8z"/>'),
} as const;

/** The cup of a habit: a pearl drops into it. */
export const pearl = (l: Look, area: Area, name: string, data: string, share = 0) =>
  `<button class="tick pearl ${l}" style="--c:var(--a${area});--part:${share.toFixed(3)}" role="checkbox" aria-checked="${kept(l)}" aria-label="${esc(name)}" ${data}><i></i></button>`;
/** The frame of a thing: the enamel flows in. */
export const enamel = (done: boolean, area: Area, name: string, data: string) =>
  `<button class="tick enamel ${done ? 'done' : 'open'}" style="--c:var(--a${area})" role="checkbox" aria-checked="${done}" aria-label="${esc(name)}" ${data}><i>${ICON.check}</i></button>`;

export const chip = (label: string, on: boolean, data: string, area?: Area) => `<button class="chip${on ? ' on' : ''}" aria-pressed="${on}"${area === undefined ? '' : ` style="--c:var(--a${area})"`} ${data}>${area === undefined ? '' : '<i></i>'}${esc(label)}</button>`;
/** Something that is on or off: a pearl in a groove. */
export const toggle = (label: string, on: boolean, data: string) => `<button class="toggle${on ? ' on' : ''}" role="switch" aria-checked="${on}" ${data}><span>${esc(label)}</span><i></i></button>`;
export const num = (n: number) => `<b data-num="${n}">${n.toLocaleString('ro-RO')}</b>`;

const at = (m: number, r: number) => { const a = angleOf(m); return `${(50 + Math.sin(a) * r).toFixed(2)} ${(50 - Math.cos(a) * r).toFixed(2)}`; };
const bow = (from: number, to: number, r: number) => { const long = Math.min(to - from, DAY - 1); return `M${at(from, r)}A${r} ${r} 0 ${long > DAY / 2 ? 1 : 0} 1 ${at(from + long, r)}`; };

/** A day as a ring drawn with lines: small in the strip of the week, large where the real dial cannot be drawn. */
export function ringOf(k: DayKey, minute: number, s: State, inside: string, large = false): string {
  const shape = shapeOf(k, s), next = shapeOf(add(k, 1), s), r = large ? 36 : 43, w = large ? 7 : 9, stroke = (d: string, color: string, width: number, extra = '') => `<path d="${d}" stroke="${color}" stroke-width="${width}"${extra}/>`;
  const sleep = shape.bed < shape.wake + DAY - 60 ? stroke(bow(shape.bed, Math.min(next.wake + DAY, shape.wake + DAY), r), 'var(--dusk)', w) : '';
  const arcs = arcsOf(k, minute, s).map((a) => stroke(bow(a.from, Math.max(a.to, a.from + 25), a.lane === 1 ? r + w / 4 : a.lane === 2 ? r - w / 4 : r), `var(--a${a.area})`, (a.lane ? w / 2 : w) - 1.6, a.state === 'shift' ? ' opacity=".42" stroke-dasharray="1.6 1.6"' : a.state === 'past' ? ' opacity=".4"' : a.state === 'plan' ? ' opacity=".78"' : '')).join('');
  const face = large ? Array.from({ length: 12 }, (_, i) => { const [x, y] = at((i + 1) * 120, 45.5).split(' '); return `<text x="${x}" y="${y}">${(i + 1) * 2}</text>`; }).join('') + `<path class="hand" d="M50 50L${at(minute, 35)}"/><circle class="hub" cx="50" cy="50" r="2.4"/>` : '';
  return `<svg class="ring${large ? ' large' : ''}" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="${r}" stroke="var(--groove)" stroke-width="${w}"/>${sleep}${arcs}${face}${inside}</svg>`;
}
export const dayNumber = (k: DayKey) => String(dateOf(k).getDate());
/** For a sentence that goes on after a comma. */
export const lower = (s: string) => s.charAt(0).toLocaleLowerCase('ro') + s.slice(1);
export const field = (label: string, inner: string) => `<div class="field"><span>${label}</span>${inner}</div>`;
