/* The small pieces the screens are made of. */
import { kept, type Look } from '../logic/habits.ts';
import { clamp, dateOf, type DayKey } from '../logic/time.ts';
import type { Area } from '../logic/types.ts';
import { esc } from './dom.ts';

const icon = (path: string) => `<svg viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`;
export const ICON = {
  gear: icon('<circle cx="12" cy="12" r="3.1"/><path d="M12 3.2v2.6M12 18.2v2.6M3.2 12h2.6M18.2 12h2.6M5.8 5.8l1.8 1.8M16.4 16.4l1.8 1.8M18.2 5.8l-1.8 1.8M7.6 16.4l-1.8 1.8"/><circle cx="12" cy="12" r="6.4"/>'),
  left: icon('<path d="M14.5 5.5 8 12l6.5 6.5"/>'), right: icon('<path d="M9.5 5.5 16 12l-6.5 6.5"/>'), close: icon('<path d="m6.5 6.5 11 11M17.5 6.5l-11 11"/>'),
  play: icon('<path class="solid" d="M8.2 5.6v12.8a.7.7 0 0 0 1.07.6l10-6.4a.7.7 0 0 0 0-1.2l-10-6.4a.7.7 0 0 0-1.07.6z"/>'),
  check: icon('<path d="m6 12.6 4 4L18 8"/>'), down: icon('<path d="M5.5 9.5 12 16l6.5-6.5"/>'), calendar: icon('<path d="M5 6.5h14v12.5H5zM5 10.5h14M8.5 4v4M15.5 4v4"/>'),
  minus: icon('<path d="M6 12h12"/>'), plus: icon('<path d="M12 6v12M6 12h12"/>'), top: icon('<path class="solid" d="M12 17.5 5.6 7.4h12.8z"/>'),
  home: icon('<path d="M4.5 11 12 4.6l7.5 6.4v8.5h-5v-5.5h-5v5.5h-5z"/>'),
  tasks: icon('<rect x="4.5" y="4.5" width="15" height="15" rx="4"/><path d="m8.6 12.2 2.3 2.3 4.6-4.8"/>'),
  habits: icon('<circle cx="12" cy="12" r="7.6"/><circle class="solid" cx="12" cy="12" r="3.3"/>'),
  goals: icon('<path d="M6 20.5v-16M6 5h11l-2.2 3.7L17 12.4H6"/>'),
  journal: icon('<path d="M6 4.5h11.5v15H8a2 2 0 0 1-2-2zM6 17.5a2 2 0 0 1 2-2h9.5M9.5 8.5h5"/>'),
  notes: icon('<path d="M5.5 4.5h13v10l-5 5h-8zM13.5 19.5v-5h5M8.5 9h7M8.5 12h4"/>'),
  tools: icon('<path d="M4.5 7h8.5M17 7h2.5M4.5 17h2.5M11 17h8.5M4.5 12h3M12 12h7.5"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/><circle cx="9.8" cy="12" r="2"/>'),
  guides: icon('<path d="M8 3.5v17M16 3.5v17M8 7.5h8M8 12h8M8 16.5h8"/>'),
  focus: icon('<circle cx="12" cy="13" r="7.4"/><path d="M12 13V9.2M10 3.5h4M17.8 6.6l1.4-1.4"/>'),
  review: icon('<path d="M4.5 19.5h15M7.5 16.5v-4M12 16.5V8M16.5 16.5v-6"/>'),
  more: icon('<circle class="solid" cx="5.5" cy="12" r="1.7"/><circle class="solid" cx="12" cy="12" r="1.7"/><circle class="solid" cx="18.5" cy="12" r="1.7"/>'),
  pin: icon('<path d="M9.3 4.5h5.4l-.9 5 3.2 3v1.6H7v-1.6l3.2-3zM12 14.1v6"/>'),
  trash: icon('<path d="M5 7h14M10 7V5h4v2M7 7l1 12.5h8L17 7"/>'),
  photo: icon('<rect x="3.5" y="5.5" width="17" height="13" rx="3"/><circle cx="9" cy="10.4" r="1.8"/><path d="m5 17 4.4-3.8 3 2.4 3.1-3 3.9 3.8"/>'),
  search: icon('<circle cx="11" cy="11" r="6"/><path d="m15.5 15.5 4 4"/>'),
  flame: icon('<path d="M12 20.5c3.5 0 6-2.4 6-5.8 0-3.2-2.3-5-3.5-7.5-.6 1.7-1.5 2.6-2.7 3.2C11.7 7.7 10.8 5.2 9 3.5c.3 3-3 5.6-3 10.4 0 3.8 2.6 6.6 6 6.6z"/>'),
  breath: icon('<path d="M4 9h10a2.5 2.5 0 1 0-2.5-2.5M4 13h14a2.5 2.5 0 1 1-2.5 2.5M4 17h6"/>'),
  matrix: icon('<rect x="4.5" y="4.5" width="15" height="15" rx="3"/><path d="M12 4.5v15M4.5 12h15"/>'),
  bulb: icon('<path d="M9.2 17.5h5.6M10 20.5h4M12 3.5a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2v1.1h5v-1.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3.5z"/>'),
  branch: icon('<path d="M6.5 4.5v15M6.5 13.5a4 4 0 0 0 4-4h8M15.5 6.5l3 3-3 3"/>'),
  moon: icon('<path d="M19 14.5A7.5 7.5 0 1 1 9.5 5a6 6 0 0 0 9.5 9.5z"/>'),
  inbox: icon('<path d="M4.5 13.5 6.6 5h10.8l2.1 8.5v5h-15zM4.5 13.5H9l1 2h4l1-2h4.5"/>'),
  wand: icon('<path d="m5 19 9.5-9.5M14.5 4.5v2.2M18.3 8.6h2.2M17.3 5.6l-1.5 1.5M19.5 12.6 18 11"/>'),
  bell: icon('<path d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 1.6H5zM10 20.5h4"/>'),
  save: icon('<path d="M12 4.5v10M8 10.5l4 4 4-4M5 16.5v3h14v-3"/>'),
  edit: icon('<path d="m15 5.5 3.5 3.5L9 18.5H5.5V15z"/>'),
  sun: icon('<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4"/>'),
  person: icon('<circle cx="12" cy="8.6" r="3.6"/><path d="M5 20c.6-3.8 3.4-6 7-6s6.4 2.2 7 6"/>'),
  shifts: icon('<path d="M5 6.5h14v12.5H5zM5 10.5h14M8.5 4v4M15.5 4v4"/><path class="solid" d="M8 13h3v3H8z"/>'),
} as const;

/** The mark of the app: a dial with a single hand. */
export const LOGO = '<svg class="logo" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="12.4"/><path d="M16 5.6v2.6M26.4 16h-2.6M16 26.4v-2.6M5.6 16h2.6"/><path class="hand" d="M16 16 21.6 10.4"/><circle class="hub" cx="16" cy="16" r="2.4"/></svg>';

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

/** A ring that fills, for a share from 0 to 1. */
export function ring(share: number, color: string, inside = '', width = 9): string {
  const r = 50 - width / 2 - 1, v = clamp(share, 0, 1);
  return `<svg class="pring" viewBox="0 0 100 100" aria-hidden="true"><circle class="groove" cx="50" cy="50" r="${r}" stroke-width="${width}"/>${v > 0.004 ? `<circle class="arc" cx="50" cy="50" r="${r}" style="stroke:${color}" stroke-width="${width}" pathLength="100" stroke-dasharray="${(v * 100).toFixed(2)} 200" transform="rotate(-90 50 50)"/>` : ''}${inside}</svg>`;
}
/** A bar that fills, in the colour of what holds it unless told another. */
export const meter = (share: number, color = '') => `<span class="meter" style="--v:${clamp(share, 0, 1).toFixed(3)}${color ? `;--c:${color}` : ''}"><i></i></span>`;
/** A face for a mood from 1 to 5: the mouth bends with it. */
export function face(n: number): string {
  const bend = [-3.4, -1.7, 0, 1.9, 3.6][n - 1] ?? 0;
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.6"/><circle class="solid" cx="9.1" cy="10" r="1"/><circle class="solid" cx="14.9" cy="10" r="1"/><path d="M8.4 14.6Q12 ${(14.6 + bend).toFixed(1)} 15.6 14.6"/></svg>`;
}
/** The title of a page, with what stands beside it on the right. */
export const head = (title: string, sub = '', right = '') => `<header class="head"><div><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div>${right ? `<div class="side-acts">${right}</div>` : ''}</header>`;
export const dayNumber = (k: DayKey) => String(dateOf(k).getDate());
/** For a sentence that goes on after a comma. */
export const lower = (s: string) => s.charAt(0).toLocaleLowerCase('ro') + s.slice(1);
export const field = (label: string, inner: string) => `<div class="field"><span>${label}</span>${inner}</div>`;
export const source = (name: string, link: string) => (link ? `<a class="source" href="${link}" target="_blank" rel="noopener">${esc(name)}</a>` : '');
