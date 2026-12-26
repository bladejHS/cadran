/* The first minutes: a few questions answered on the real dial, then the ten habits, chosen and explained. */
import { begin } from '../logic/acts.ts';
import { chosen, FIRST, PROOFS } from '../logic/catalogue.ts';
import { shapeOf } from '../logic/rhythm.ts';
import { add, clock, monday, num, span, weekday } from '../logic/time.ts';
import { AIMS, type Aim } from '../logic/types.ts';
import { DIALS } from '../dial/themes.ts';
import { spotOf, type Face } from '../dial/stage.ts';
import { faceOf } from '../logic/face.ts';
import { act, minute, render, seedFor, state, today, ui } from './core.ts';
import { esc, haptic } from './dom.ts';
import { chip, ICON } from './parts.ts';
import { brushes, fileButton, grid, takeBrush } from './month.ts';
import { isPreset, settingActs, shiftRows, stepper, swatch } from './settings.ts';

const STEPS = ['salut', 'somn', 'ture', 'calendar', 'scop', 'pasi', 'cadran', 'lista'] as const;
type Step = (typeof STEPS)[number];
let step: Step = 'salut', answered = false, steps = 5000, list: string[] = [], off = new Set<string>(), whole = false;
const AIMS_TEXT: Record<Aim, [string, string]> = {
  energie: ['Mai multă energie', 'Somn, lumină, mișcare'], minte: ['Minte limpede', 'Concentrare și mai puțin telefon'], corp: ['Corp mai sănătos', 'Pași, forță, mâncare'], liniste: ['Mai multă liniște', 'Respirație, oameni, seri fără ecran'], timp: ['Timp pentru ce contează', 'Plan, concentrare, ordine'],
};

/** An iPhone keeps what is written in the browser apart from the app on the home screen: who begins here begins twice. */
const inBrowser = () => 'standalone' in navigator && navigator.standalone === false;
function body(): string {
  const next = (label = 'Mai departe', soft = false) => `<div class="onward"><button class="wide${soft ? ' soft' : ''}" data-act="next">${label}</button></div>`;
  const ask = (title: string, line: string) => `<h1>${title}</h1><p class="lead">${line}</p>`;
  if (step === 'salut') {
    const what = 'Un tur al acului înseamnă o zi întreagă. Pe inel stă planul, mărgelele sunt obiceiurile, iar porțiunea cu stele e somnul.', title = 'Ziua ta, pe un singur cadran';
    return inBrowser() ? `${ask(title, what)}<p class="lead">Pune aplicația întâi pe ecranul principal, din meniul de partajare, și deschide-o de acolo. Ce scrii aici, în browser, nu trece în ea.</p>${next('Încep totuși aici', true)}` : `${ask(title, `${what} Îți pun câteva întrebări și îl așez după tine.`)}${next('Începem')}`;
  }
  if (step === 'somn') { const d = shapeOf(today(), { ...state, shiftWork: false }); return `${ask('Când te trezești de obicei?', 'Alege ora din zilele obișnuite și cât ai vrea să dormi.')}${stepper('wake-by', 'trezirea', clock(state.wake), 'Trezirea')}${stepper('need-by', 'de somn', span(state.need), 'Somnul', true)}<p class="hint center">Culcare pe la ${clock(d.bed)}.</p>${next()}`; }
  if (step === 'ture') return `${ask('Lucrezi în ture?', 'Dacă da, trezirea, somnul și orele obiceiurilor se mută singure după fiecare tură.')}<div class="chips big">${chip('Da, în trei schimburi', state.shiftWork && isPreset('three'), 'data-act="shift-on" data-to="three"')}${chip('Ture de 12 ore', state.shiftWork && isPreset('long'), 'data-act="shift-on" data-to="long"')}${chip('Program fix', state.shiftWork && isPreset('fixed'), 'data-act="shift-on" data-to="fixed"')}${chip('Nu', !state.shiftWork, 'data-act="shift-off"')}</div>${state.shiftWork ? `${shiftRows()}<p class="hint">Atinge o oră ca s-o schimbi. În zilele de noapte îți cer doar varianta scurtă a obiceiurilor; o poți opri din Setări.</p>` : ''}${next()}`;
  if (step === 'calendar') return `${ask('Ce ture ai zilele astea?', 'Alege un schimb și trage cu degetul peste zile. După ce pui două rotații la fel, restul se continuă singur.')}${brushes()}${grid(monday(today()), 4)}<div class="acts">${fileButton}</div>${next(Object.keys(state.shifts).length ? 'Mai departe' : 'Le pun mai târziu')}`;
  if (step === 'scop') return `${ask('Ce vrei să schimbi întâi?', 'Alege unul sau două. După ele aleg obiceiurile.')}<ul class="aims">${AIMS.map((a) => { const at = state.aims.indexOf(a); return `<li><button class="${at >= 0 ? 'on' : ''}" aria-pressed="${at >= 0}" data-act="goal" data-to="${a}"><span><b>${AIMS_TEXT[a][0]}</b><small>${AIMS_TEXT[a][1]}</small></span><i>${at >= 0 ? ICON.check : ''}</i></button></li>`; }).join('')}</ul>${next(state.aims.length ? 'Mai departe' : 'Alege tu')}`;
  if (step === 'pasi') return `${ask('Câți pași faci acum pe zi?', 'Pornim de unde ești, nu de la 10.000. Îi găsești în aplicația Sănătate.')}<div class="chips big">${[3000, 4000, 5000, 6000, 7000, 8000].map((n) => chip(`Cam ${num(n)}`, steps === n, `data-act="steps" data-to="${n}"`)).join('')}</div>${next()}`;
  if (step === 'cadran') return `${ask('Alege cadranul', 'Îl poți schimba oricând.')}<div class="lacquers">${DIALS.map((d) => swatch(d, state.dial === d)).join('')}</div>${next('Arată-mi obiceiurile')}`;
  const on = list.filter((id) => !off.has(id));
  return `<h1>Obiceiurile tale</h1><p class="lead">Le-am ales după cât de bune sunt dovezile și după ce vrei să schimbi. ${whole ? 'Pornesc toate azi.' : `Primele ${Math.min(FIRST, on.length)} pornesc azi, celelalte intră pe rând, când acestea se țin.`}</p>
<ul class="ten">${list.map((id) => { const s = seedFor(id); if (!s) return ''; const at = on.indexOf(id); return `<li class="${off.has(id) ? 'off' : ''}" data-key="p:${id}" style="--c:var(--a${s.area})"><button class="line" data-act="seed" data-id="${id}"><span><b>${esc(s.name)}</b><small>${esc(s.line)}</small><small class="proofs">${PROOFS[s.proof]}${off.has(id) ? '' : id === 'pui' ? ', când vine o noapte' : whole || at < FIRST ? ', de azi' : ', pe rând'}</small></span></button><button class="round" data-act="leave-out" data-to="${id}" aria-pressed="${!off.has(id)}" aria-label="${off.has(id) ? 'Pune la loc' : 'Lasă pe dinafară'} ${esc(s.name)}">${off.has(id) ? ICON.plus : ICON.minus}</button></li>`; }).join('')}</ul>
<div class="chips">${chip('Le vreau pe toate de azi', whole, 'data-act="all-now"')}</div><p class="hint">Cu cinci e mai ușor de ținut. Apasă pe oricare ca să vezi ce a găsit studiul.</p>${next('Pornesc')}`;
}

export function startHtml(safeTop: number): string {
  const spot = spotOf('today', safeTop), shown = STEPS.filter((s) => s !== 'calendar' || state.shiftWork), at = shown.indexOf(step), high = step === 'lista' || step === 'calendar' ? spotOf('plan', safeTop).height - 96 + 62 : spot.height;
  return `<section class="stage" style="height:${high.toFixed(0)}px"><header class="top"><p class="steps" aria-label="Pasul ${at + 1} din ${shown.length}">${shown.map((_, i) => `<i class="${i <= at ? 'on' : ''}"></i>`).join('')}</p>${at > 0 ? `<button class="round" data-act="before" aria-label="Înapoi">${ICON.left}</button>` : ''}</header></section><section class="question" data-key="q:${step}">${body()}</section>`;
}
/** The list and the calendar need the whole page; the other questions are asked under the dial. */
export const startPlace = () => (step === 'lista' || step === 'calendar' ? 'plan' : 'today');
export const isStart = () => state.born === null;
/** What the dial shows beside each question. On the greeting it is a day that could be anyone's, so that the words have
 *  something to point at; when shifts are asked about, today gets the first of them. */
export function startFace(f: Face): Face {
  if (step === 'salut') return {
    ...f, reserve: 0.82,
    arcs: ([[540, 660, 0], [720, 765, 3], [870, 930, 0], [1050, 1125, 1], [1140, 1185, 2]] as const).map(([from, to, area], i) => ({ from, to, area, state: i < 2 ? 'done' as const : 'plan' as const, lane: 0 as const })),
    beads: ([[435, 5], [450, 5], [500, 0], [1020, 1], [1200, 4], [1290, 5], [1310, 0]] as const).map(([at, area], i) => ({ at, area, done: i < 3, row: 0 })),
    segments: ([5, 5, 0, 1, 4, 5, 0] as const).map((area, i) => ({ area, state: i < 3 ? 'done' as const : 'open' as const })),
  };
  const k = today(), id = state.shiftTypes[0]?.id;
  return step === 'ture' && state.shiftWork && id && !state.shifts[k] ? faceOf(k, minute(), { ...state, shifts: { ...state.shifts, [k]: id } }) : f;
}

function turn(by: 1 | -1): void {
  const shown = STEPS.filter((s) => s !== 'calendar' || state.shiftWork), to = shown[shown.indexOf(step) + by];
  if (!to) { finish(); return; }
  step = to; haptic();
  // shifts are the first answer offered: whoever has none says so with one tap
  if (step === 'ture' && !answered) { answered = true; state.shiftWork = true; }
  // the same hours every day need no painting
  if (step === 'calendar' && isPreset('fixed') && !Object.keys(state.shifts).length) for (let i = 0; i < 28; i++) { const k = add(monday(today()), i); if (weekday(k) < 5) state.shifts[k] = 'p'; }
  takeBrush(step === 'calendar' ? state.shiftTypes[0]?.id ?? null : null);
  if (step === 'lista') { list = chosen(state.aims); off = new Set(); if (state.shiftWork) list.splice(FIRST, 0, 'pui'); }
  render(); scrollTo(0, 0);
}
function finish(): void {
  const k = today(), on = list.filter((id) => !off.has(id));
  haptic(true);
  act(() => {
    state.born = k; ui.day = k; ui.week = monday(k); ui.review = monday(k);
    on.forEach((id, i) => { if (whole || i < FIRST || id === 'pui') begin(id, k, state, id === 'pasi' ? Math.min(8000, steps + (steps < 7000 ? 1000 : 0)) : undefined); });
    state.queue = whole ? [] : on.filter((id, i) => i >= FIRST && id !== 'pui');
  });
  step = 'salut'; takeBrush(null);
}
export const startActs: Record<string, (d: DOMStringMap) => void> = {
  next() { turn(1); }, before() { turn(-1); },
  'shift-on'(d) { state.shiftWork = true; if (isPreset(d['to'] ?? '')) { haptic(); act(() => {}); } else settingActs['types']?.(d); }, 'shift-off'() { haptic(); act(() => { state.shiftWork = false; }); },
  goal(d) { const a = AIMS.find((x) => x === d['to']); if (!a) return; haptic(); act(() => { state.aims = state.aims.includes(a) ? state.aims.filter((x) => x !== a) : [...state.aims, a].slice(-2); }); },
  steps(d) { steps = Number(d['to']); haptic(); render(); },
  'leave-out'(d) { const id = d['to'] ?? ''; if (off.has(id)) off.delete(id); else off.add(id); haptic(); render(); },
  'all-now'() { whole = !whole; haptic(); render(); },
};
