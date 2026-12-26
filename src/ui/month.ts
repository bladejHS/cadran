/* A month at a glance, where shifts are painted with a finger, brought from a calendar file, or carried on by themselves. */
import { shiftsFrom } from '../logic/ics.ts';
import { extend, rota } from '../logic/rota.ts';
import { crosses, shiftOn } from '../logic/rhythm.ts';
import { slots } from '../logic/plan.ts';
import { add, clock, count, DAY_LETTERS, dateOf, keyOf, longDate, monday, MONTHS, shortDate, upper, type DayKey } from '../logic/time.ts';
import type { ShiftType } from '../logic/types.ts';
import { act, go, render, state, today, toast, ui } from './core.ts';
import { esc, haptic } from './dom.ts';
import { ICON } from './parts.ts';
import { closeSheet, openSheet, paintSheet } from './sheet.ts';

/** Early, late or night: said by a colour, wherever a shift is a single letter. */
export const shiftTone = (t: Pick<ShiftType, 'from' | 'to'>) => (crosses({ from: t.from, to: t.to <= t.from ? t.to + 1440 : t.to }) ? 'night' : t.from >= 660 ? 'late' : 'early');
export const badge = (k: DayKey) => { const t = shiftOn(k, state); return t ? `<small class="badge ${shiftTone(t)}">${esc(t.short)}</small>` : '<small class="badge none"></small>'; };

let first: DayKey = '', brush: string | null = null;
const monthStart = (k: DayKey) => `${k.slice(0, 8)}01`;
const shift = (k: DayKey, by: number): DayKey => { const d = dateOf(k); d.setMonth(d.getMonth() + by, 1); return keyOf(d); };

/** 06–14 when both fall on the hour, the whole clock otherwise. */
const hours = (t: Pick<ShiftType, 'from' | 'to'>) => (t.from % 60 || t.to % 60 ? `${clock(t.from)}–${clock(t.to)}` : `${clock(t.from).slice(0, 2)}–${clock(t.to).slice(0, 2)}`);
export function brushes(): string {
  const button = (id: string, label: string, tone: string, short: string) => `<button class="brush${brush === id ? ' on' : ''}" aria-pressed="${brush === id}" data-act="brush" data-id="${id}"><small class="badge ${tone}">${short}</small><span>${label}</span></button>`;
  return `<div class="brushes">${state.shiftTypes.map((t) => button(t.id, `${esc(t.name)}<br>${hours(t)}`, shiftTone(t), esc(t.short))).join('')}${button('', 'Liber', 'none', '')}</div>`;
}
/** A month as a grid; with a brush in hand, days are painted, otherwise they open. */
export function grid(from: DayKey, weeks: number, only?: string): string {
  const now = today();
  return `<div class="month${state.shiftWork ? ' duty' : ''}${brush === null ? '' : ' paint'}" id="month"${brush === null ? '' : ' data-own'}>${DAY_LETTERS.map((d) => `<em aria-hidden="true">${d}</em>`).join('')}${Array.from({ length: weeks * 7 }, (_, i) => {
    const k = add(from, i), t = shiftOn(k, state), n = brush === null ? slots(k, state).length : 0;
    return `<button class="${only && !k.startsWith(only) ? 'other' : ''}${k === now ? ' now' : ''}${k === ui.day ? ' on' : ''}" data-act="cell" data-day="${k}" aria-label="${esc(`${longDate(k)}${t ? `, ${t.name}` : ''}`)}"><span>${dateOf(k).getDate()}${!only && k.endsWith('-01') ? ` ${(MONTHS[dateOf(k).getMonth()] ?? '').slice(0, 3)}` : ''}</span>${state.shiftWork ? badge(k) : ''}${n ? `<i style="--n:${Math.min(3, n)}"></i>` : ''}</button>`;
  }).join('')}</div>`;
}
/** What the pattern already painted would give next, and until when. */
function further(): string {
  const r = rota(state);
  // the place is kept when there is nothing to carry on: a sheet that grows would slide other days under the finger
  if (!r) return '<p class="hint further">Pictează un ciclu întreg și începutul următorului, iar aplicația îl poate continua singură.</p>';
  return `<button class="wide soft further" data-act="rota">Continuă rotația până pe ${shortDate(add(r.last, 91))}</button>`;
}
export const fileButton = '<label class="pill">Adu turele din calendar<input type="file" accept=".ics,text/calendar" data-file="shifts" aria-label="Fișier de calendar cu ture"></label>';

function monthHtml(): string {
  const d = dateOf(first);
  return `<header class="pager"><button class="round" data-act="month-by" data-by="-1" aria-label="Luna dinainte">${ICON.left}</button><h2>${upper(MONTHS[d.getMonth()] ?? '')} ${d.getFullYear()}</h2><button class="round" data-act="month-by" data-by="1" aria-label="Luna următoare">${ICON.right}</button></header>
${grid(monday(first), 6, first.slice(0, 7))}
${state.shiftWork ? `<section class="part"><h3>${brush === null ? 'Pune turele' : 'Trage cu degetul peste zile'}</h3>${brushes()}${brush === null ? '<p class="hint">Alege un schimb, apoi atinge zilele. Orele de trezire și de somn se calculează singure.</p>' : ''}${further()}<div class="acts">${fileButton}<a class="quiet" href="#/setari" data-act="close">Schimbă orele turelor</a></div></section>`
    : '<div class="acts end"><button class="pill" data-act="shifts-on">Lucrez în ture</button></div>'}`;
}
export function monthSheet(k: DayKey = ui.day): void { first = monthStart(k); brush = null; openSheet(monthHtml); }

function paintDay(k: DayKey): void {
  if (brush === null || (state.shifts[k] ?? '') === brush) return;
  haptic();
  act(() => { if (brush) state.shifts[k] = brush; else delete state.shifts[k]; });
}
export function bindPaint(sheet: HTMLElement): void {
  let on = false;
  const under = (ev: PointerEvent) => { const el = document.elementFromPoint(ev.clientX, ev.clientY)?.closest<HTMLElement>('.month.paint [data-day]'); const k = el?.dataset['day']; if (k) paintDay(k); };
  sheet.addEventListener('pointerdown', (ev) => { on = ev.target instanceof Element && !!ev.target.closest('.month.paint'); if (on) under(ev); });
  sheet.addEventListener('pointermove', (ev) => { if (on) under(ev); });
  for (const name of ['pointerup', 'pointercancel'] as const) sheet.addEventListener(name, () => { on = false; });
}

export const monthActs: Record<string, (d: DOMStringMap) => void> = {
  month() { monthSheet(); },
  'month-by'(d) { first = shift(first, Number(d['by'])); paintSheet(); },
  brush(d) { const id = d['id'] ?? ''; brush = brush === id ? null : id; haptic(); render(); },
  cell(d) { const k = d['day']; if (!k || brush !== null) return; ui.day = k; ui.ghosts = []; closeSheet(); if (location.hash === '#/plan') render(); else go('plan'); },
  rota() { haptic(true); act(() => extend(state), 'Turele merg mai departe'); },
  'shifts-on'() { act(() => { state.shiftWork = true; }); },
};
export function takeBrush(id: string | null): void { brush = id; }

export async function importShifts(file: File): Promise<void> {
  const text = await file.text(), found = shiftsFrom(text, state.shiftTypes), days = Object.keys(found.shifts).sort(), from = days[0], to = days.at(-1);
  if (!from || !to) { toast('În fișier nu am găsit nicio tură de 5 până la 16 ore.'); return; }
  haptic(true);
  act(() => {
    state.shiftWork = true;
    state.shiftTypes.push(...found.types);
    // the file knows its whole stretch: a day of it without a shift is a free one
    for (let k = from; k <= to; k = add(k, 1)) { const id = found.shifts[k]; if (id) state.shifts[k] = id; else delete state.shifts[k]; }
  }, `Am adus ${count(days.length, 'tură', 'ture')}, din ${shortDate(from)} până în ${shortDate(to)}`);
  first = monthStart(from < today() && to >= today() ? today() : from);
  paintSheet();
}
