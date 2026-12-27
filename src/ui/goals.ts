/* Goals: the list with where each one stands, the library to start from, and the page of one goal with its steps, its
   number, the habits that carry it and the plans that guard it. */
import { templateOf, TEMPLATES, type Template } from '../logic/goalbook.ts';
import { addGoal, addPlan, addStep, carry, current, dropStep, finish, fromTemplate, logMeasure, missing, nextStep, openGoals, pace, plansOf, progress, reached, removeGoal, toggleStep, type Pace } from '../logic/goals.ts';
import { guideOf } from '../logic/guides.ts';
import { alive, goalOn, look, markOf } from '../logic/habits.ts';
import { STAGES, standing } from '../logic/stages.ts';
import { add, count, isKey, near, num, shortDate, type DayKey } from '../logic/time.ts';
import { AREAS, isArea, type Area, type Goal } from '../logic/types.ts';
import { act, go, render, seedFor, state, today, toast } from './core.ts';
import { esc, haptic } from './dom.ts';
import { chip, field, head, ICON, meter, pearl, ring, source } from './parts.ts';
import { closeSheet, openSheet } from './sheet.ts';
import { guideSheet } from './guides.ts';

const PACE: Record<Pace, string> = { ahead: 'Înaintea ritmului', on: 'În ritm', behind: 'În urmă' };
/** The day of a goal, with the year when it is not this one. */
const dayText = (k: DayKey, now: DayKey) => `${shortDate(k)}${k.slice(0, 4) === now.slice(0, 4) ? '' : ` ${k.slice(0, 4)}`}`;
const dueText = (g: Goal, now: DayKey) => (g.done ? `Atins ${near(g.done, now) === shortDate(g.done) ? `pe ${dayText(g.done, now)}` : near(g.done, now)}` : !g.due ? 'Fără termen' : g.due < now ? 'Termenul a trecut' : `Până pe ${dayText(g.due, now)}`);

export function goalLine(g: Goal, now: DayKey): string {
  const p = progress(g), pc = g.shelved ? null : pace(g, now), next = nextStep(g), m = g.measure, at = current(g);
  const line = [dueText(g, now), m && at !== null ? `${num(at)} din ${num(m.to)} ${m.unit}` : next && !g.done ? `urmează: ${next.name}` : ''].filter(Boolean).join(', ');
  return `<li data-key="g:${g.id}"><button class="goal-row" data-act="goal" data-id="${g.id}" style="--c:var(--a${g.area})"><span class="name"><b>${esc(g.name)}</b><small>${esc(line)}</small></span><em>${Math.round(p * 100)}%</em>${meter(p)}${pc ? `<small class="pace ${pc}">${PACE[pc]}</small>` : ''}</button></li>`;
}
/** What the library offers: shift goals only to whoever works in shifts, and nothing already begun. */
export const library = (): Template[] => TEMPLATES.filter((t) => (state.shiftWork || !t.duty) && !openGoals(state).some((g) => g.seed === t.id));
const templateRow = (t: Template) => `<li class="seed" data-key="t:${t.id}"><button class="line" data-act="template" data-id="${t.id}"><i class="dot" style="--c:var(--a${t.area})"></i><span><b>${esc(t.name)}</b><small>${esc(t.line)}</small></span></button><button class="pill" data-act="template" data-id="${t.id}">Adaugă</button></li>`;
export const planLine = (when: string, then: string) => `<span class="ifthen"><em>Dacă</em> ${esc(when)}, <em>atunci</em> ${esc(then)}.</span>`;

export function goalsHtml(): string {
  const k = today(), live = openGoals(state), done = state.goals.filter((g) => g.done).sort((a, b) => (b.done ?? '').localeCompare(a.done ?? '')), shelved = state.goals.filter((g) => !g.done && g.shelved);
  const mean = live.length ? live.reduce((a, g) => a + progress(g), 0) / live.length : 0, plans = state.plans;
  return `${head('Obiective', live.length ? `${count(live.length, 'obiectiv activ', 'obiective active')}, în medie la ${Math.round(mean * 100)}%` : 'Ce vrei să atingi în lunile care vin', '<button class="pill full" data-act="goal-new">Adaugă</button>')}
${live.length ? `<section class="panel" data-key="open"><ul class="goal-list">${live.map((g) => goalLine(g, k)).join('')}</ul></section>` : '<section class="panel" data-key="none"><p class="lead">Un obiectiv precis, împărțit în pași mici și legat de obiceiurile care îl duc. Alege unul din bibliotecă sau fă-l pe al tău.</p><button class="wide" data-act="goal-new">Alege un obiectiv</button></section>'}
<section class="panel" data-key="plans"><header class="ph"><h2>Planurile dacă–atunci</h2><button class="more" data-act="plans">${plans.length ? 'Toate' : 'Adaugă'}</button></header>${plans.length ? `<ul class="plans">${plans.slice(-4).reverse().map((p) => `<li data-key="p:${p.id}">${planLine(p.when, p.then)}</li>`).join('')}</ul>` : '<p class="lead">Alege dinainte ce faci când apare un obstacol: „dacă mă sună cineva când lucrez, atunci îl sun înapoi la pauză”. Planurile de felul acesta te duc mult mai des la ce ți-ai propus.</p>'}</section>
${library().length ? `<section class="panel" data-key="library"><header class="ph"><h2>Din bibliotecă</h2></header><ul class="rows">${library().map(templateRow).join('')}</ul><button class="wide soft" data-act="goal-own">Fă unul al tău</button></section>` : ''}
${done.length ? `<details class="panel fold" data-key="done"><summary><h2>Atinse</h2><p>${done.length}</p>${ICON.down}</summary><ul class="goal-list">${done.map((g) => goalLine(g, k)).join('')}</ul></details>` : ''}
${shelved.length ? `<details class="panel fold" data-key="shelved"><summary><h2>Puse deoparte</h2><p>${shelved.length}</p>${ICON.down}</summary><ul class="goal-list">${shelved.map((g) => goalLine(g, k)).join('')}</ul></details>` : ''}
<button class="panel link-card" data-act="guide" data-id="obiective" data-key="guide"><span class="ic">${ICON.guides}</span><span><b>Obiective care se țin</b><small>Cum alegi, cum împarți, cum pregătești obstacolele și cum urmărești.</small></span>${ICON.right}</button>`;
}

// ---- one goal
let opened = '';
export function goalSheet(id: string): void { opened = id; openSheet(() => goalHtml(opened)); }
function goalHtml(id: string): string {
  const g = state.goals.find((x) => x.id === id), k = today();
  if (!g) return '<header class="title"><div><h2>Obiectivul nu mai e în listă</h2></div></header>';
  const p = progress(g), pc = g.done || g.shelved ? null : pace(g, k), t = templateOf(g.seed), guide = guideOf(t?.guide ?? null), m = g.measure, at = current(g), gid = `data-id="${g.id}"`;
  const doneSteps = g.steps.filter((x) => x.done).length, plans = plansOf(g, state), lacking = g.done ? [] : missing(g, k, state);
  const figure = m && at !== null ? `${num(at)} din ${num(m.to)} ${esc(m.unit)}` : g.steps.length ? `${doneSteps} din ${count(g.steps.length, 'pas', 'pași')}` : 'Fără pași încă';
  const habits = g.habits.flatMap((hid) => { const h = state.habits.find((x) => x.id === hid); return h ? [h] : []; });
  const habitRows = habits.map((h) => { const live = !h.until && alive(h, k), l = look(h, k, state), goal = goalOn(h, k), at0 = live ? standing(h, k, state).at : null; return `<li class="row" data-key="gh:${h.id}"><button class="line" data-act="habit" data-id="${h.id}"><span><b>${esc(h.name)}</b><small>${at0 === null ? 'scos din listă' : `Treapta: ${STAGES[at0]}`}</small></span></button>${live ? pearl(l, h.area, h.name, `data-act="tick" data-id="${h.id}" data-day="${k}"`, goal ? Math.min(1, (markOf(h, k, state)?.v ?? 0) / goal) : 0) : ''}</li>`; }).join('');
  const lackRows = lacking.map((seed) => { const s = seedFor(seed); return s ? `<li class="seed" data-key="gl:${seed}"><div class="line"><span><b>${esc(s.name)}</b><small>${esc(s.line)}</small></span></div><button class="pill" data-act="g-carry" ${gid} data-seed="${seed}">Începe</button></li>` : ''; }).join('');
  return `<header class="title"><div><h2>${esc(g.name)}</h2><p>${esc(dueText(g, k))}${pc ? `, <span class="pace ${pc}">${PACE[pc].toLocaleLowerCase('ro')}</span>` : ''}</p></div></header>
<div class="goal-figure" style="--c:var(--a${g.area})">${ring(p, 'var(--c)', `<text x="50" y="50">${Math.round(p * 100)}%</text>`)}<div><b>${figure}</b>${g.why ? `<small>${esc(g.why)}</small>` : ''}</div></div>
${reached(g) && !g.done ? `<section class="note good" data-key="reached"><p>Ai atins ținta. Îl treci la cele atinse?</p><div class="acts"><button class="pill full" data-act="g-finish" ${gid}>Da, e atins</button></div></section>` : ''}
${m && !g.done ? `<section class="part"><h3>Unde ești acum</h3><form class="inline" data-form="measure" ${gid}><input type="text" inputmode="decimal" name="value" maxlength="12" autocomplete="off" placeholder="${esc(m.unit)}, azi" aria-label="Cât e acum, în ${esc(m.unit)}"><button class="pill" type="submit">Notează</button></form>${m.log.length ? `<p class="hint">${m.log.slice(-5).reverse().map(([d, v]) => `${near(d, k)}: ${num(v)}`).join(', ')}. La început: ${num(m.from)}.</p>` : `<p class="hint">La început: ${num(m.from)} ${esc(m.unit)}. Notează măcar o dată pe săptămână: progresul scris te duce mai departe decât cel ținut în minte.</p>`}</section>` : ''}
<section class="part"><h3>Pașii</h3>${g.steps.length ? `<ul class="goal-steps">${g.steps.map((x) => `<li class="step${x.done ? ' done' : ''}${!x.done && x.due && x.due < k ? ' late' : ''}" data-key="s:${x.id}"><button class="check" role="checkbox" aria-checked="${x.done !== null}" aria-label="${esc(x.name)}" data-act="g-step" ${gid} data-step="${x.id}">${ICON.check}</button><span><b>${esc(x.name)}</b><small>${x.done ? `făcut ${near(x.done, k)}` : x.due ? `până pe ${dayText(x.due, k)}` : ''}</small></span><button class="round" data-act="g-step-drop" ${gid} data-step="${x.id}" aria-label="Scoate pasul ${esc(x.name)}">${ICON.close}</button></li>`).join('')}</ul>` : '<p class="lead">Împarte-l în pași de una sau două săptămâni.</p>'}
<form class="inline" data-form="step" ${gid}><input type="text" name="name" maxlength="120" enterkeyhint="done" autocomplete="off" placeholder="Încă un pas" aria-label="Un pas nou"><button class="pill" type="submit">Adaugă</button></form></section>
${habitRows || lackRows ? `<section class="part"><h3>Obiceiurile care îl duc</h3><ul class="rows">${habitRows}${lackRows}</ul></section>` : ''}
<section class="part"><h3>Dacă–atunci</h3>${plans.length ? `<ul class="plans">${plans.map((x) => `<li data-key="gp:${x.id}">${planLine(x.when, x.then)}<button class="round" data-act="plan-drop" data-id="${x.id}" aria-label="Scoate planul">${ICON.close}</button></li>`).join('')}</ul>` : '<p class="lead">Ce te-ar putea opri, și ce faci atunci.</p>'}
<form class="ifthen-form" data-form="plan" data-goal="${g.id}"><input type="text" name="when" maxlength="200" autocomplete="off" placeholder="Dacă…" aria-label="Dacă"><input type="text" name="then" maxlength="200" autocomplete="off" enterkeyhint="done" placeholder="atunci…" aria-label="Atunci"><button class="pill" type="submit">Păstrează planul</button></form>
${g.woop ? `<dl class="woop"><dt>Dorința</dt><dd>${esc(g.woop.wish)}</dd><dt>Cel mai bun rezultat</dt><dd>${esc(g.woop.outcome)}</dd><dt>Obstacolul</dt><dd>${esc(g.woop.obstacle)}</dd><dt>Planul</dt><dd>${esc(g.woop.plan)}</dd></dl>` : ''}<div class="acts"><button class="pill" data-act="woop" data-goal="${g.id}">${g.woop ? 'Refă WOOP' : 'Fă WOOP pentru el'}</button>${guide ? `<button class="pill" data-act="guide" data-id="${guide.id}">Ghidul</button>` : ''}</div></section>
<details class="part fold"><summary><h3>Schimbă</h3>${ICON.down}</summary>
${field('Nume', `<input type="text" maxlength="120" data-change="g-name" ${gid} value="${esc(g.name)}">`)}
${field('De ce contează pentru tine', `<textarea rows="2" maxlength="400" data-change="g-why" ${gid} placeholder="Într-o propoziție">${esc(g.why)}</textarea>`)}
${field('Termen', `<div class="chips"><label class="chip${g.due ? ' on' : ''}">${g.due ? dayText(g.due, k) : 'Alege ziua'}<input type="date" data-change="g-due" ${gid} value="${g.due ?? add(k, 56)}" aria-label="Termenul"></label>${chip('Fără termen', g.due === null, `data-act="g-nodue" ${gid}`)}</div>`)}
${field('Culoarea', `<div class="chips">${AREAS.map((a, i) => (isArea(i) ? chip(a, g.area === i, `data-act="g-area" ${gid} data-to="${i}"`, i) : '')).join('')}</div>`)}
<div class="acts end">${g.done ? `<button class="pill" data-act="g-finish" ${gid}>Nu e încă atins</button>` : `<button class="pill" data-act="g-finish" ${gid}>E atins</button><button class="pill" data-act="g-shelve" ${gid}>${g.shelved ? 'Îl reiau' : 'Pune-l deoparte'}</button>`}<button class="pill" data-act="g-delete" ${gid}>Șterge-l</button></div></details>`;
}

// ---- from the library
let picked = new Set<string>(), from = '';
export function templateSheet(id: string): void {
  const t = templateOf(id);
  if (!t) return;
  picked = new Set(t.habits.filter((seed) => !state.habits.some((h) => h.seed === seed && !h.until)));
  from = t.measure ? String(t.measure.from) : '';
  openSheet(() => templateHtml(id));
}
function templateHtml(id: string): string {
  const t = templateOf(id), k = today();
  if (!t) return '';
  const guide = guideOf(t.guide);
  const habits = t.habits.map((seed) => {
    const s = seedFor(seed), has = state.habits.some((h) => h.seed === seed && !h.until && alive(h, k)), on = has || picked.has(seed);
    return s ? `<li class="row" data-key="th:${seed}"><button class="line pick" role="checkbox" aria-checked="${on}" data-act="t-habit" data-seed="${seed}"${has ? ' aria-disabled="true"' : ''}><i class="place${on ? ' on' : ''}" style="--c:var(--a${s.area})">${on ? ICON.check : ''}</i><span><b>${esc(s.name)}</b><small>${has ? 'Îl ai deja' : esc(s.line)}</small></span></button></li>` : '';
  }).join('');
  return `<header class="title"><div><h2>${esc(t.name)}</h2><p>${esc(t.line)}</p></div></header>
<section class="part"><p>${esc(t.why)}</p>${source(t.source, t.link)}</section>
<section class="part"><h3>Pașii, în ${count(t.weeks, 'săptămână', 'săptămâni')}</h3><ol class="ladder-list">${t.steps.map((x) => `<li>${esc(x)}</li>`).join('')}</ol><p class="hint">Primesc fiecare câte o zi până la termen. Îi poți schimba oricând.</p></section>
${t.measure ? `<section class="part"><h3>De unde pornești</h3>${field(`Acum, în ${esc(t.measure.unit)}`, `<input type="text" inputmode="decimal" maxlength="12" data-input="t-from" value="${esc(from)}">`)}<p class="hint">Ținta: ${num(t.measure.to)} ${esc(t.measure.unit)}.</p></section>` : ''}
${habits ? `<section class="part"><h3>Obiceiurile care îl duc</h3><p class="lead">Cele bifate încep azi.</p><ul class="rows">${habits}</ul></section>` : ''}
<button class="wide" data-act="t-start" data-id="${t.id}">Încep obiectivul</button>${guide ? `<div class="acts end"><button class="quiet" data-act="guide" data-id="${guide.id}">Citește ghidul: ${esc(guide.title.toLocaleLowerCase('ro'))}</button></div>` : ''}`;
}
/** The list of the library, from the button that adds. */
export function newGoalSheet(): void {
  openSheet(() => `<header class="title"><div><h2>Un obiectiv nou</h2><p>Alege unul gata împărțit în pași, sau fă-l pe al tău.</p></div></header><button class="wide soft" data-act="goal-own">Fă unul al tău</button><section class="part"><h3>Din bibliotecă</h3><ul class="rows">${library().map(templateRow).join('')}</ul></section>`);
}

// ---- one made by hand
interface Draft { name: string; why: string; area: Area; weeks: number | null; unit: string; from: string; to: string; steps: string }
const blank = (): Draft => ({ name: '', why: '', area: 0, weeks: 8, unit: '', from: '', to: '', steps: '' });
let draft = blank();
export function ownGoalSheet(): void {
  draft = blank();
  openSheet(() => `<header class="title"><div><h2>Un obiectiv al tău</h2><p>Precis și greu, dar cu pași mici.</p></div></header>
${field('Ce vrei să atingi', `<input type="text" maxlength="120" data-input="gd-name" value="${esc(draft.name)}" placeholder="De exemplu, permisul de conducere">`)}
${field('De ce contează pentru tine', `<textarea rows="2" maxlength="400" data-input="gd-why" placeholder="Într-o propoziție">${esc(draft.why)}</textarea>`)}
${field('În cât timp', `<div class="chips">${[4, 8, 12, 26, 52].map((w) => chip(w === 52 ? 'Un an' : count(w, 'săptămână', 'săptămâni'), draft.weeks === w, `data-act="gd-weeks" data-to="${w}"`)).join('')}${chip('Fără termen', draft.weeks === null, 'data-act="gd-weeks" data-to="0"')}</div>`)}
${field('Culoarea', `<div class="chips">${AREAS.map((a, i) => (isArea(i) ? chip(a, draft.area === i, `data-act="gd-area" data-to="${i}"`, i) : '')).join('')}</div>`)}
${field('Un număr de urmărit, dacă are', `<div class="three-inputs"><input type="text" maxlength="20" data-input="gd-unit" value="${esc(draft.unit)}" placeholder="lei, pagini, km" aria-label="Unitatea"><input type="text" inputmode="decimal" maxlength="12" data-input="gd-from" value="${esc(draft.from)}" placeholder="acum" aria-label="De la"><input type="text" inputmode="decimal" maxlength="12" data-input="gd-to" value="${esc(draft.to)}" placeholder="ținta" aria-label="Până la"></div>`)}
${field('Pașii, câte unul pe rând', `<textarea rows="4" maxlength="2000" data-input="gd-steps" placeholder="Primul pas\nAl doilea pas">${esc(draft.steps)}</textarea>`)}
<button class="wide" data-act="gd-save">Încep obiectivul</button>`, { focus: 'input' });
}
const decimal = (v: string): number | null => { const n = Number(v.replace(/\s/g, '').replace(',', '.')); return v.trim() && Number.isFinite(n) ? n : null; };

// ---- what the taps do
const find = (d: DOMStringMap) => state.goals.find((g) => g.id === d['id']);
export const goalActs: Record<string, (d: DOMStringMap) => void> = {
  goal(d) { goalSheet(d['id'] ?? ''); },
  'goal-new'() { if (library().length) newGoalSheet(); else ownGoalSheet(); },
  'goal-own'() { ownGoalSheet(); },
  template(d) { templateSheet(d['id'] ?? ''); },
  't-habit'(d) { const seed = d['seed'] ?? ''; if (state.habits.some((h) => h.seed === seed && !h.until)) return; if (picked.has(seed)) picked.delete(seed); else picked.add(seed); haptic(); render(); },
  't-start'(d) {
    const id = d['id'] ?? '', n = decimal(from);
    haptic(true); closeSheet();
    const g = act(() => fromTemplate(id, today(), state, [...picked], n ?? undefined), (x) => `${x?.name ?? 'Obiectivul'} începe azi`);
    if (g) { go('obiective'); window.setTimeout(() => goalSheet(g.id), 260); }
  },
  'gd-weeks'(d) { const n = Number(d['to']); draft.weeks = n > 0 ? n : null; haptic(); render(); },
  'gd-area'(d) { const n = Number(d['to']); if (isArea(n)) { draft.area = n; haptic(); render(); } },
  'gd-save'() {
    const name = draft.name.trim(), k = today(), a = decimal(draft.from), b = decimal(draft.to);
    if (!name) { document.querySelector<HTMLInputElement>('[data-input=gd-name]')?.focus(); return; }
    haptic(true); closeSheet();
    const g = act(() => addGoal({ name, area: draft.area, why: draft.why, due: draft.weeks ? add(k, draft.weeks * 7) : null, measure: a !== null && b !== null && a !== b ? { unit: draft.unit.trim().slice(0, 20), from: a, to: b } : null, steps: draft.steps.split('\n') }, k, state), `${name} începe azi`);
    go('obiective'); window.setTimeout(() => goalSheet(g.id), 260);
  },
  'g-step'(d) { const g = find(d); if (!g) return; let did = false; haptic(true); act(() => { did = toggleStep(g, d['step'] ?? '', today()); }); if (did && g.steps.every((x) => x.done) && !g.done) toast('Toți pașii sunt făcuți. Dacă e atins, apasă „E atins”.'); },
  'g-step-drop'(d) { const g = find(d); if (g) act(() => dropStep(g, d['step'] ?? ''), 'Pasul e scos'); },
  'g-carry'(d) { const g = find(d), seed = d['seed'] ?? ''; if (g) { haptic(true); act(() => carry(g, seed, today(), state), `${seedFor(seed)?.name ?? 'Obiceiul'} începe azi`); } },
  'g-finish'(d) { const g = find(d); if (!g) return; haptic(true); act(() => finish(g, today()), g.done ? `${g.name}: din nou în lucru` : `${g.name}: atins`); },
  'g-shelve'(d) { const g = find(d); if (g) act(() => { g.shelved = !g.shelved; }, g.shelved ? `${g.name}: reluat` : `${g.name}: pus deoparte`); },
  'g-delete'(d) { const g = find(d); if (g) { closeSheet(); act(() => removeGoal(g, state), `${g.name}: șters`); } },
  'g-nodue'(d) { const g = find(d); if (g) act(() => { g.due = null; for (const x of g.steps) if (!x.done) x.due = null; }); },
  'g-area'(d) { const g = find(d), n = Number(d['to']); if (g && isArea(n)) act(() => { g.area = n; }); },
  'plan-drop'(d) { const id = d['id']; act(() => { state.plans = state.plans.filter((p) => p.id !== id); }, 'Planul e scos'); },
  guide(d) { guideSheet(d['id'] ?? ''); },
};
export const goalChanges: Record<string, (d: DOMStringMap, value: string) => void> = {
  'g-name'(d, v) { const g = find(d); if (g && v.trim()) act(() => { g.name = v.trim().slice(0, 120); }); },
  'g-why'(d, v) { const g = find(d); if (g) act(() => { g.why = v.trim().slice(0, 400); }); },
  'g-due'(d, v) { const g = find(d); if (g && isKey(v)) act(() => { g.due = v; }); },
};
export const goalInputs: Record<string, (value: string) => void> = {
  't-from'(v) { from = v; },
  'gd-name'(v) { draft.name = v; }, 'gd-why'(v) { draft.why = v; }, 'gd-unit'(v) { draft.unit = v; }, 'gd-from'(v) { draft.from = v; }, 'gd-to'(v) { draft.to = v; }, 'gd-steps'(v) { draft.steps = v; },
};
export const goalForms: Record<string, (form: HTMLFormElement) => void> = {
  measure(form) {
    const g = state.goals.find((x) => x.id === form.dataset['id']), box = form.querySelector('input'), n = decimal(box?.value ?? '');
    if (!g?.measure || !box || n === null) { box?.focus(); return; }
    box.value = ''; box.blur(); haptic(true);
    act(() => logMeasure(g, n, today()), `${g.name}: ${num(n)} ${g.measure.unit}`);
  },
  step(form) {
    const g = state.goals.find((x) => x.id === form.dataset['id']), box = form.querySelector('input');
    if (!g || !box?.value.trim()) return;
    const name = box.value; box.value = ''; haptic();
    act(() => addStep(g, name, g.due));
  },
  plan(form) {
    const when = form.querySelector<HTMLInputElement>('[name=when]'), then = form.querySelector<HTMLInputElement>('[name=then]'), goal = form.dataset['goal'] || null;
    if (!when || !then) return;
    if (!when.value.trim()) { when.focus(); return; }
    if (!then.value.trim()) { then.focus(); return; }
    const a = when.value, b = then.value; when.value = ''; then.value = ''; then.blur(); haptic(true);
    act(() => addPlan(a, b, goal, state, Date.now()), 'Planul e păstrat');
  },
};
