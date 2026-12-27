/* All the things to do: by the day they fall on, or in the four boxes of urgent and important. */
import { behind, slots, waiting, type Slot } from '../logic/plan.ts';
import { BOX_ORDER, BOXES, hintOf, inBox, MATRIX_SOURCE, openOnce, setBox, unsorted } from '../logic/matrix.ts';
import { add, clock, count, isKey, near, span, upper, type DayKey } from '../logic/time.ts';
import { isBox, type Item } from '../logic/types.ts';
import { act, state, today, render } from './core.ts';
import { esc, haptic } from './dom.ts';
import { chip, enamel, head, ICON, source } from './parts.ts';
import { repeatText } from './things.ts';

let view: 'list' | 'matrix' = 'list';
export function showMatrix(): void { view = 'matrix'; }

const MARK = `<i class="mark" role="img" aria-label="Contează">${ICON.top}</i>`;
function row(i: Item, day: DayKey | null, at: number | null, long: number, done: boolean, k: DayKey, dated: boolean): string {
  const top = day !== null && (state.tops[day] ?? []).includes(i.id), box = i.box === undefined ? '' : (BOXES[i.box]?.name ?? '').toLocaleLowerCase('ro');
  const line = [dated && day ? upper(near(day, k)) : '', at === null ? '' : clock(at), span(long), i.repeat ? repeatText(i.repeat) : '', box].filter(Boolean).join(', ');
  return `<li class="row${done ? ' is-done' : ''}" data-key="tk:${i.id}@${day ?? ''}"><button class="line" data-act="item" data-id="${i.id}" data-day="${day ?? ''}"><span><b>${top ? MARK : ''}${esc(i.name)}</b><small>${esc(line)}</small></span></button>${enamel(done, i.area, i.name, `data-act="done" data-id="${i.id}" data-day="${day ?? ''}"`)}</li>`;
}
const slotLine = (x: Slot, k: DayKey, dated = false) => row(x.item, x.day, x.at, x.long, x.done, k, dated);
const group = (key: string, title: string, rows: string[], extra = '') => (rows.length ? `<section class="panel" data-key="${key}"><header class="ph"><h2>${title}</h2><p>${rows.length}</p></header><ul class="rows">${rows.join('')}</ul>${extra}</section>` : '');

function listView(k: DayKey): string {
  const late = behind(k, state), soon = Array.from({ length: 6 }, (_, i) => add(k, i + 2)), last = soon[5] ?? k;
  const byHour = (a: Slot, b: Slot) => (a.at ?? 9999) - (b.at ?? 9999);
  const days = soon.flatMap((d) => slots(d, state).filter((x) => !x.item.repeat)).map((x) => slotLine(x, k, true));
  const later = state.items.filter((i) => !i.repeat && !i.done && i.day !== null && i.day > last).sort((a, b) => (a.day ?? '').localeCompare(b.day ?? '')).map((i) => row(i, i.day, i.at, i.long, false, k, true));
  const done = state.items.filter((i) => !i.repeat && i.done && i.day !== null && i.day >= add(k, -14) && i.day < k).sort((a, b) => (b.day ?? '').localeCompare(a.day ?? '')).slice(0, 30).map((i) => row(i, i.day, i.at, i.long, true, k, true));
  return `${group('late', 'Rămase din urmă', late.map((i) => row(i, i.day, i.at, i.long, false, k, true)), `<button class="wide soft" data-act="all-today">${late.length === 1 ? 'Îl mut azi' : 'Le mut pe toate azi'}</button>`)}
${group('today', 'Azi', slots(k, state).sort(byHour).map((x) => slotLine(x, k)))}
${group('tomorrow', 'Mâine', slots(add(k, 1), state).sort(byHour).map((x) => slotLine(x, k)))}
${group('soon', 'În zilele următoare', days)}
${group('later', 'Mai târziu', later)}
${group('waiting', 'Fără zi, în așteptare', waiting(state).map((i) => row(i, null, null, i.long, false, k, false)))}
${done.length ? `<details class="panel fold" data-key="done"><summary><h2>Făcute în ultimele două săptămâni</h2><p>${done.length}</p>${ICON.down}</summary><ul class="rows">${done.join('')}</ul></details>` : ''}
${!openOnce(state).length && !slots(k, state).length ? '<section class="panel" data-key="empty"><p class="lead">Nimic de făcut deocamdată. Apasă pe Adaugă și scrie cum ai spune: „dentist joi la 10”.</p></section>' : ''}`;
}

function matrixView(k: DayKey): string {
  const tomorrow = add(k, 1), rest = unsorted(state);
  const quad = (n: (typeof BOX_ORDER)[number]) => { const list = inBox(n, state), b = BOXES[n]; return `<section class="panel quad q${n}" data-key="q${n}"><header><h2>${b?.name ?? ''}</h2><small>${b?.line ?? ''}</small></header>${list.length ? `<ul class="rows">${list.map((i) => `<li class="row" data-key="qi:${i.id}"><button class="line" data-act="item" data-id="${i.id}" data-day="${i.day ?? ''}"><span><b>${esc(i.name)}</b><small>${i.day ? upper(near(i.day, k)) : 'Fără zi'}</small></span></button>${enamel(false, i.area, i.name, `data-act="done" data-id="${i.id}" data-day="${i.day ?? ''}"`)}</li>`).join('')}</ul>` : '<p class="empty">Nimic aici.</p>'}</section>`; };
  return `${rest.length ? `<section class="panel" data-key="unsorted"><header class="ph"><h2>De împărțit</h2><p>${rest.length}</p></header><ul class="rows">${rest.map((i) => { const hint = hintOf(i, k, tomorrow, state); return `<li class="row tall" data-key="u:${i.id}"><div class="line"><span><b>${esc(i.name)}</b><small>${i.day ? upper(near(i.day, k)) : 'Fără zi'}, ${span(i.long)}</small><span class="chips boxes">${BOX_ORDER.map((n) => `<button class="chip${hint === n ? ' hinted' : ''}" data-act="i-box" data-id="${i.id}" data-to="${n}">${BOXES[n]?.act ?? ''}</button>`).join('')}</span></span></div></li>`; }).join('')}</ul><p class="hint">Conturul arată ce ar ieși după zi și după cele trei alese; hotărăști tu.</p></section>` : ''}
<div class="matrix">${BOX_ORDER.map(quad).join('')}</div>
<p class="hint">Ne repezim la ce e urgent chiar și când importantul aduce mai mult. Cutiile te opresc o clipă să alegi. ${source(...MATRIX_SOURCE)}</p>`;
}

export function tasksHtml(): string {
  const k = today(), open = openOnce(state).length, todayLeft = slots(k, state).filter((x) => !x.done).length;
  return `${head('Sarcini', open || todayLeft ? `${count(todayLeft, 'lucru', 'lucruri')} azi, ${count(open, 'deschis', 'deschise')} în total` : 'Tot ce ai de făcut, într-un singur loc', '<button class="pill full" data-act="add">Adaugă</button>')}
<div class="seg" data-key="seg">${chip('Pe zile', view === 'list', 'data-act="t-view" data-to="list"')}${chip('Urgent și important', view === 'matrix', 'data-act="t-view" data-to="matrix"')}</div>
${view === 'list' ? listView(k) : matrixView(k)}`;
}

export const taskActs: Record<string, (d: DOMStringMap) => void> = {
  't-view'(d) { view = d['to'] === 'matrix' ? 'matrix' : 'list'; haptic(); render(); },
  'i-box'(d) {
    const i = state.items.find((x) => x.id === d['id']), n = Number(d['to']);
    if (!i || !isBox(n)) return;
    haptic();
    act(() => setBox(i, n), i.box === n ? `${i.name}: scos din cutie` : `${i.name}: ${(BOXES[n]?.name ?? '').toLocaleLowerCase('ro')}`);
  },
};
export const dayOrToday = (d: DOMStringMap): DayKey => (isKey(d['day']) ? d['day'] : today());
