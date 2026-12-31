/* Things: written in one line the way they are said, opened, changed, chosen as the three of the day, put back in place. */
import { addItem, moveTo, place, removeItem, setRepeat, setTop } from '../logic/acts.ts';
import { BOX_ORDER, BOXES } from '../logic/matrix.ts';
import { spentOn } from '../logic/focus.ts';
import { behind, slotOf, slots, waiting } from '../logic/plan.ts';
import { areaOf, understand, USUAL, type Said } from '../logic/say.ts';
import { add, clamp, clock, DAY, DAY_LETTERS, DAYS, isKey, near, span, upper, weekday, type DayKey } from '../logic/time.ts';
import { AREAS, isArea, type Area, type Item, type Repeat } from '../logic/types.ts';
import { act, minute, render, state, today, toast } from './core.ts';
import { esc, haptic, patch } from './dom.ts';
import { chip, enamel, field, ICON } from './parts.ts';
import { closeSheet, openSheet } from './sheet.ts';
import { ownSheet } from './habitsheet.ts';

export function repeatText(r: Repeat | null): string {
  if (!r) return '';
  if (r.type === 'month') return 'în fiecare lună';
  if (r.type === 'every') return r.n === 1 ? 'zilnic' : r.n === 7 ? 'săptămânal' : r.n % 7 === 0 ? `la ${r.n / 7} săptămâni` : `la ${r.n} zile`;
  return r.days.length === 5 && r.days.every((d) => d < 5) ? 'în zilele lucrătoare' : r.days.length === 2 && r.days[0] === 5 ? 'în weekend' : r.days.map((d) => DAYS[d] ?? '').join(', ');
}

// ---- one line, understood as it is typed
/** `day`: chosen with a tap, undefined while nobody has. `base`: the day of the page it is added from, unless the words name another. */
interface Typed { text: string; day: DayKey | null | undefined; base: DayKey | null; at: number | null; area: Area | null; top: boolean | null; remind: number | null }
let typed: Typed = { text: '', day: undefined, base: null, at: null, area: null, top: null, remind: 10 };
interface Ready { name: string; day: DayKey | null; at: number | null; long: number; repeat: Repeat | null; area: Area; top: boolean; said: Said }
function ready(): Ready {
  const said = understand(typed.text, today()), known = [...state.items].reverse().find((i) => i.name.toLocaleLowerCase('ro') === said.name.toLocaleLowerCase('ro'));
  const day = typed.day !== undefined ? typed.day : said.day ?? typed.base, area = typed.area ?? said.area ?? areaOf(said.name) ?? known?.area ?? 0;
  // a thing done before keeps its usual length and colour
  return { name: said.name, day, at: day ? said.at ?? typed.at : null, long: said.long ?? known?.long ?? USUAL[area], repeat: day ? said.repeat : null, area: typed.area ?? known?.area ?? area, top: typed.top ?? said.top, said };
}
const whenText = (x: Pick<Ready, 'day' | 'at' | 'long' | 'repeat'>) => [x.day ? upper(near(x.day, today())) : 'Fără zi, în așteptare', x.at === null ? '' : `${clock(x.at)}–${clock(x.at + x.long)}`, x.at === null ? span(x.long) : '', repeatText(x.repeat)].filter(Boolean).join(', ');

function preview(): string {
  const x = ready(), k = today(), late = x.day !== null && x.day < k;
  return `<div class="heard${x.name ? '' : ' blank'}"><div><b>${x.name ? `${x.top ? `<i class="mark">${ICON.top}</i>` : ''}${esc(x.name)}` : 'Aici vezi ce am înțeles'}</b><small>${x.name || typed.text ? esc(whenText(x)) : 'Ziua, ora, durata și cât de des se repetă'}</small></div>${enamel(false, x.area, '', 'tabindex="-1" aria-hidden="true"')}</div>
${late ? '<p class="hint">Ziua aceea a trecut deja.</p>' : ''}
<div class="chips">${chip('Azi', x.day === k, `data-act="add-set" data-day="${k}"`)}${chip('Mâine', x.day === add(k, 1), `data-act="add-set" data-day="${add(k, 1)}"`)}<label class="chip${x.day && x.day !== k && x.day !== add(k, 1) ? ' on' : ''}">${x.day && x.day !== k && x.day !== add(k, 1) ? esc(near(x.day, k)) : 'Altă zi'}<input type="date" data-change="add-day" value="${x.day ?? k}" aria-label="Ziua"></label>${chip('Fără zi', x.day === null, 'data-act="add-set" data-day=""')}</div>
<div class="chips">${AREAS.map((a, i) => (isArea(i) ? chip(a, x.area === i, `data-act="add-set" data-area="${i}"`, i) : '')).join('')}</div>
${x.day && !x.repeat ? `<div class="chips">${chip('Contează în ziua aceea', x.top, 'data-act="add-set" data-top="1"')}</div>` : ''}
${x.day && x.at !== null ? remindField(typed.remind, 'data-act="add-remind"') : ''}`;
}
export function addSheet(start: { day?: DayKey | null; at?: number } = {}): void {
  typed = { text: '', day: undefined, base: start.day ?? null, at: start.at ?? null, area: null, top: null, remind: 10 };
  openSheet(() => `<form data-form="add"><h2 class="hush">Adaugă</h2><div class="say"><input id="say" type="text" autocomplete="off" autocapitalize="sentences" enterkeyhint="done" maxlength="160" data-input="say" placeholder="Sală mâine la 18, o oră jumate" aria-label="Ce ai de făcut" value="${esc(typed.text)}"></div><div id="heard">${preview()}</div>
<div class="acts end"><button class="wide" type="submit">Adaugă în plan</button><button class="quiet" type="button" data-act="as-habit">Fă din el un obicei</button></div></form>`, { focus: '#say' });
}
function hear(): void { const box = document.getElementById('heard'); if (box) patch(box, preview()); }
export function submitAdd(): void {
  const x = ready();
  if (!x.name) { document.getElementById('say')?.focus(); return; }
  haptic(true); closeSheet();
  let full = false;
  const remind = typed.remind;
  act(() => { const i = addItem({ name: x.name, area: x.area, day: x.day, at: x.at, long: x.long, repeat: x.repeat }, false, state); if (x.at !== null && remind !== 10) i.remind = remind; if (x.top && x.day) full = !setTop(i, x.day, state); return i; }, () => `${x.name}: ${x.day ? near(x.day, today()) : 'în așteptare'}${x.at === null ? '' : ` la ${clock(x.at)}`}${full ? '. Ai deja trei lucruri importante în ziua aceea' : ''}`);
}

// ---- one thing
const LONGS = [15, 30, 45, 60, 90, 120];
const REMINDS: [number | null, string][] = [[null, 'Fără'], [0, 'La ora lui'], [10, '10 min'], [30, '30 min'], [60, 'O oră'], [120, '2 ore'], [1440, 'Cu o zi']];
const remindField = (now: number | null, data: string) => field('Amintește-mi înainte', `<div class="chips">${REMINDS.map(([n, label]) => chip(label, now === n, `${data} data-to="${n ?? ''}"`)).join('')}</div>${state.cal ? '' : '<p class="hint">Sună după ce legi Calendarul, o singură dată: <a href="#/setari">Setări → Alarme</a>.</p>'}`);
function itemHtml(i: Item, k: DayKey | null): string {
  const now = today(), day = k ?? i.day, slot = day ? slotOf(i, day, state) : null, at = slot ? slot.at : i.at, long = slot ? slot.long : i.long, done = slot ? slot.done : i.done, spent = spentOn(i.id, state), id = `data-id="${i.id}" data-day="${day ?? ''}"`, isTop = !!day && (state.tops[day] ?? []).includes(i.id);
  const repeats: [string, string, boolean][] = [['none', 'Nu', !i.repeat], ['1', 'Zilnic', i.repeat?.type === 'every' && i.repeat.n === 1], ['days', 'În anumite zile', i.repeat?.type === 'days'], ['7', 'Săptămânal', i.repeat?.type === 'every' && i.repeat.n === 7], ['month', 'Lunar', i.repeat?.type === 'month']];
  const days = i.repeat?.type === 'days' ? i.repeat.days : [];
  return `<header class="title"><div><h2>${esc(i.name)}</h2><p>${esc([day ? upper(near(day, now)) : 'În așteptare', at === null ? span(long) : `${clock(at)}–${clock(at + long)}`, repeatText(i.repeat)].filter(Boolean).join(', '))}</p></div>${enamel(done, i.area, i.name, `data-act="done" ${id}`)}</header>
${i.resume ? `<p class="lead">Ai rămas la: ${esc(i.resume)}</p>` : ''}
<div class="acts">${done ? '' : `<button class="pill full" data-act="start" data-type="item" data-id="${i.id}" data-long="${long}">Pornește cronograful</button>`}${day && !i.repeat ? `<button class="pill${isTop ? ' on' : ''}" aria-pressed="${isTop}" data-act="i-top" ${id}>${isTop ? 'Contează' : 'Contează în ziua asta'}</button>` : ''}</div>
${spent ? `<p class="hint">Ai lucrat ${span(spent)} la asta${spent > (i.guess ?? i.long) * 1.2 ? `, față de ${span(i.guess ?? i.long)} cât credeai` : ''}.</p>` : ''}${i.moved >= 2 && !done ? `<p class="hint">L-ai mutat de ${i.moved} ori. Împarte-l într-un prim pas de zece minute sau scoate-l.</p>` : ''}
${field('Nume', `<input type="text" maxlength="120" data-change="i-name" ${id} value="${esc(i.name)}">`)}
${field(i.repeat ? 'Ziua asta' : 'Ziua', `<div class="chips">${chip('Azi', day === now, `data-act="i-day" ${id} data-to="${now}"`)}${chip('Mâine', day === add(now, 1), `data-act="i-day" ${id} data-to="${add(now, 1)}"`)}<label class="chip${day && day !== now && day !== add(now, 1) ? ' on' : ''}">${day && day !== now && day !== add(now, 1) ? esc(near(day, now)) : 'Altă zi'}<input type="date" data-change="i-date" ${id} value="${day ?? now}" aria-label="Ziua"></label>${i.repeat ? '' : chip('Fără zi', day === null, `data-act="i-day" ${id} data-to=""`)}</div>`)}
${day ? field('Ora', `<div class="chips"><label class="chip${at === null ? '' : ' on'}">${at === null ? 'Alege ora' : clock(at)}<input type="time" data-change="i-at" ${id} value="${at === null ? '09:00' : clock(at)}" aria-label="Ora"></label>${at === null || i.repeat ? '' : chip('Fără oră', false, `data-act="i-loose" ${id}`)}</div>`) : ''}
${day && at !== null ? remindField(i.remind === undefined ? 10 : i.remind, `data-act="i-remind" ${id}`) : ''}
${field('Cât durează', `<div class="chips">${[...new Set([...LONGS, long])].sort((a, b) => a - b).map((n) => chip(span(n), long === n, `data-act="i-long" ${id} data-to="${n}"`)).join('')}</div>`)}
${day ? field('Se repetă', `<div class="chips">${repeats.map(([to, label, on]) => chip(label, on, `data-act="i-repeat" ${id} data-to="${to}"`)).join('')}</div>${i.repeat?.type === 'days' ? `<div class="chips week">${DAYS.map((d, n) => `<button class="chip${days.includes(n) ? ' on' : ''}" aria-pressed="${days.includes(n)}" aria-label="${d}" data-act="i-weekday" ${id} data-to="${n}">${DAY_LETTERS[n]}</button>`).join('')}</div>` : ''}`) : ''}
${field('Culoarea', `<div class="chips">${AREAS.map((a, n) => (isArea(n) ? chip(a, i.area === n, `data-act="i-area" ${id} data-to="${n}"`, n) : '')).join('')}</div>`)}
${i.repeat || done ? '' : field('Urgent și important', `<div class="chips boxes">${BOX_ORDER.map((n) => chip(BOXES[n]?.name ?? '', i.box === n, `data-act="i-box" data-id="${i.id}" data-to="${n}"`)).join('')}</div>`)}
<div class="acts end">${i.repeat ? `<button class="pill" data-act="i-remove" ${id}>Scoate-l doar ${day ? near(day, now) : 'acum'}</button><button class="pill" data-act="i-remove" data-whole="1" ${id}>Scoate-l de tot</button>` : `<button class="pill" data-act="i-remove" data-whole="1" ${id}>Scoate-l</button>`}</div>`;
}
/** The day an open thing is looked at: it follows the thing when it moves. */
let open: { id: string; day: DayKey | null } = { id: '', day: null };
export function itemSheet(id: string, day: DayKey | null): void {
  open = { id, day: isKey(day) ? day : null };
  openSheet(() => { const i = state.items.find((x) => x.id === open.id); return i ? itemHtml(i, open.day) : '<h2>Lucrul acesta nu mai e în plan</h2>'; });
}

/** Brought to today, a thing whose hour has gone by keeps no hour. */
function bring(i: Item, from: DayKey, to: DayKey | null): Item {
  const moved = moveTo(i, from, to, state);
  if (to === today() && moved.at !== null && moved.at < minute()) moved.at = null;
  return moved;
}

// ---- the three of the day
export function topsSheet(k: DayKey = today()): void {
  openSheet(() => {
    const now = today(), tops = state.tops[k] ?? [], list = slots(k, state).filter((x) => !x.done || x.top >= 0), wait = waiting(state), late = behind(k, state);
    const row = (i: Item, line: string) => { const on = tops.includes(i.id); return `<li class="row" data-key="t:${i.id}"><button class="line pick" role="checkbox" aria-checked="${on}" data-act="pick" data-id="${i.id}" data-day="${k}"><i class="place${on ? ' on' : ''}">${on ? tops.indexOf(i.id) + 1 : ''}</i><span><b>${esc(i.name)}</b><small>${esc(line)}</small></span></button></li>`; };
    return `<header class="title"><div><h2>Ce contează ${near(k, now)}</h2><p>Cel mult trei. Dacă doar astea ies, ziua e bună.</p></div></header>
<ul class="rows">${list.map((x) => row(x.item, x.at === null ? span(x.long) : `${clock(x.at)}, ${span(x.long)}`)).join('')}${late.filter((i) => !list.some((x) => x.item === i)).map((i) => row(i, `rămas de ${i.day ? near(i.day, now) : ''}, ${span(i.long)}`)).join('')}${wait.map((i) => row(i, `în așteptare, ${span(i.long)}`)).join('')}</ul>
<form class="inline" data-form="top" data-day="${k}"><input type="text" name="name" maxlength="120" enterkeyhint="done" autocomplete="off" placeholder="Altceva" aria-label="Un lucru nou"><button class="pill" type="submit">Adaugă</button></form>
<button class="wide" data-act="close">Gata</button>`;
  });
}
/** Chosen for a day, a thing that only waited or was left behind comes to that day. */
export function pick(id: string, k: DayKey): void {
  const i = state.items.find((x) => x.id === id);
  if (!i) return;
  haptic();
  let ok = true;
  act(() => { if (!(state.tops[k] ?? []).includes(id) && (state.tops[k] ?? []).length >= 3) { ok = false; return; } if (!slotOf(i, k, state)) bring(i, i.day ?? k, k); ok = setTop(i, k, state); });
  if (!ok) toast('Ai deja trei. Scoate unul întâi.');
}

// ---- left behind
export function behindSheet(): void {
  openSheet(() => {
    const now = today(), list = behind(now, state);
    if (!list.length) return '<header class="title"><div><h2>Nimic rămas din urmă</h2></div></header><button class="wide" data-act="close">Gata</button>';
    return `<header class="title"><div><h2>Rămase din urmă</h2><p>Un lucru mutat de trei ori e, de obicei, prea mare sau nu mai contează.</p></div></header><ul class="rows">${list.map((i) => `<li class="row tall" data-key="l:${i.id}"><div class="line"><span><b>${esc(i.name)}</b><small>${i.day ? `de ${near(i.day, now)}` : ''}${i.moved ? `, mutat de ${i.moved === 1 ? 'o dată' : `${i.moved} ori`}` : ''}</small><span class="chips"><button class="chip" data-act="i-day" data-id="${i.id}" data-day="${i.day ?? ''}" data-to="${now}">Azi</button><button class="chip" data-act="i-day" data-id="${i.id}" data-day="${i.day ?? ''}" data-to="${add(now, 1)}">Mâine</button><button class="chip" data-act="i-day" data-id="${i.id}" data-day="${i.day ?? ''}" data-to="">Fără zi</button><button class="chip" data-act="i-remove" data-whole="1" data-stay="1" data-id="${i.id}" data-day="${i.day ?? ''}">Scoate-l</button></span></span></div>${enamel(false, i.area, i.name, `data-act="done" data-id="${i.id}" data-day="${i.day ?? ''}"`)}</li>`).join('')}</ul><button class="wide" data-act="all-today">${list.length === 1 ? 'Îl mut azi' : 'Le mut pe toate azi'}</button>`;
  });
}

// ---- what the taps do
const find = (d: DOMStringMap) => state.items.find((i) => i.id === d['id']);
const dayOf = (d: DOMStringMap): DayKey => (isKey(d['day']) ? d['day'] : today());
export const thingActs: Record<string, (d: DOMStringMap) => void> = {
  tops(d) { topsSheet(isKey(d['day']) ? d['day'] : today()); },
  pick(d) { pick(d['id'] ?? '', dayOf(d)); },
  'as-habit'() { ownSheet(ready().name); },
  'add-remind'(d) { const v = d['to'] ?? '', n = v === '' ? null : Number(v); if (n === null || Number.isFinite(n)) { typed.remind = n; haptic(); hear(); } },
  'add-set'(d) {
    const area = Number(d['area'] ?? NaN);
    if (d['day'] !== undefined) typed.day = isKey(d['day']) ? d['day'] : null;
    if (isArea(area)) typed.area = area;
    if (d['top'] !== undefined) typed.top = !ready().top;
    haptic(); hear();
  },
  'all-today'() { const k = today(), n = behind(k, state).length; closeSheet(); act(() => { for (const i of behind(k, state)) bring(i, i.day ?? k, k); }, n === 1 ? 'E pe lista de azi' : 'Sunt pe lista de azi'); },
  'i-top'(d) { const i = find(d); if (!i) return; let ok = true; haptic(); act(() => { ok = setTop(i, dayOf(d), state); }); if (!ok) toast('Ai deja trei lucruri importante în ziua aceea.'); },
  'i-day'(d) {
    const i = find(d), to = isKey(d['to']) ? d['to'] : null, from = isKey(d['day']) ? d['day'] : i?.day ?? today();
    if (!i || to === (isKey(d['day']) ? d['day'] : i.day)) return;
    haptic();
    act(() => { const moved = bring(i, from, to); if (open.id === i.id) open = { id: moved.id, day: to }; }, `${i.name}: ${to ? near(to, today()) : 'în așteptare'}`);
  },
  'i-remind'(d) { const i = find(d), v = d['to'] ?? '', n = v === '' ? null : Number(v); if (i && (n === null || Number.isFinite(n))) { haptic(); act(() => { i.remind = n; }); } },
  'i-loose'(d) { const i = find(d); if (i) act(() => { i.at = null; }); },
  'i-long'(d) { const i = find(d), n = Number(d['to']), k = dayOf(d); if (i) act(() => { const at = slotOf(i, k, state)?.at ?? null; if (i.repeat || i.day) place(i, k, at, n); else { i.long = n; delete i.guess; } if (i.repeat) i.long = n; }); },
  'i-area'(d) { const i = find(d), n = Number(d['to']); if (i && isArea(n)) act(() => { i.area = n; }); },
  'i-weekday'(d) { const i = find(d), n = Number(d['to']); if (i?.repeat?.type === 'days') { const { days } = i.repeat, next = days.includes(n) ? days.filter((x) => x !== n) : [...days, n].sort((a, b) => a - b); if (next.length) act(() => { i.repeat = { type: 'days', days: next }; }); } },
  'i-repeat'(d) {
    const i = find(d), to = d['to'], k = dayOf(d), is = !i?.repeat ? 'none' : i.repeat.type === 'every' ? String(i.repeat.n) : i.repeat.type;
    if (!i || is === to) return;
    haptic();
    act(() => { const next = setRepeat(i, k, to === 'none' ? null : to === 'days' ? { type: 'days', days: [weekday(k)] } : to === 'month' ? { type: 'month' } : { type: 'every', n: Number(to) || 1 }, state); if (open.id === i.id) open = { id: next.id, day: k }; });
  },
  'i-remove'(d) { const i = find(d); if (!i) return; if (d['stay'] === undefined) closeSheet(); act(() => removeItem(i, dayOf(d), d['whole'] !== undefined, state), `${i.name}: scos`); },
};
const minutes = (v: string): number | null => { const [a, b] = v.split(':').map(Number); return a !== undefined && b !== undefined && Number.isFinite(a + b) ? clamp(a * 60 + b, 0, DAY - 1) : null; };
export const thingChanges: Record<string, (d: DOMStringMap, value: string) => void> = {
  'add-day'(_, v) { if (isKey(v)) { typed.day = v; hear(); } },
  'i-name'(d, v) { const i = find(d); if (i && v.trim()) act(() => { i.name = v.trim().slice(0, 120); }); },
  'i-date'(d, v) { if (isKey(v)) thingActs['i-day']?.({ ...d, to: v }); },
  'i-at'(d, v) { const i = find(d), at = minutes(v), k = dayOf(d); if (i && at !== null) act(() => { const long = slotOf(i, k, state)?.long ?? i.long; place(i, k, at, long); }); },
};
export const thingInputs: Record<string, (value: string) => void> = { say(v) {
  // a day named after a tap on another one is the newer wish
  const before = understand(typed.text, today()).day, now = understand(v, today()).day;
  if (now !== null && now !== before) typed.day = undefined;
  typed.text = v; hear();
} };
export const thingForms: Record<string, (form: HTMLFormElement) => void> = {
  add: submitAdd,
  top(form) {
    const box = form.querySelector('input'), said = understand(box?.value ?? '', today()), k = isKey(form.dataset['day']) ? form.dataset['day'] : today();
    if (!box || !said.name) return;
    box.value = '';
    const i = addItem({ name: said.name, area: said.area ?? 0, day: k, at: said.at, long: said.long ?? USUAL[said.area ?? 0], repeat: null }, false, state);
    pick(i.id, k);
    render();
  },
};
