/* Everything about a single habit: today, the run, how settled it is, why it is worth it, and how it can be changed. */
import { begin, end, pause, resume, setGoal, setSpecial, setValue, tick } from '../logic/acts.ts';
import { CATALOGUE, LEFT_OUT, PROOFS, seedOf, told, type Seed } from '../logic/catalogue.ts';
import { alive, asks, goalOn, isEasy, isPaused, kept, lately, look, markOf, rate, streak, strengths } from '../logic/habits.ts';
import { hourOf, shapeOf } from '../logic/rhythm.ts';
import { STAGES, standing } from '../logic/stages.ts';
import { newId } from '../logic/store.ts';
import { add, clamp, clock, DAY_LETTERS, DAYS, isKey, longDate, monday, near, num, span, upper, type DayKey } from '../logic/time.ts';
import { AREAS, isArea, MOMENTS, type Area, type Habit, type Kind, type Moment, type Rhythm } from '../logic/types.ts';
import { act, minute, render, seedFor, state, today } from './core.ts';
import { esc, haptic } from './dom.ts';
import { chip, field, ICON, lower, pearl } from './parts.ts';
import { closeSheet, openSheet } from './sheet.ts';

export const MOMENT_NAMES: Record<Moment, string> = { wake: 'la trezire', morning: 'dimineața', noon: 'la prânz', afternoon: 'după-amiaza', evening: 'seara', bed: 'la culcare' };
const beforeSleep = (minutes: number) => `cu ${span(minutes)} înainte de somn`;
const AIM_NAMES = { energie: 'energie', minte: 'minte', corp: 'corp', liniste: 'liniște', timp: 'timp' } as const;
export function rhythmText(r: Rhythm): string {
  if (r.type === 'days') return r.days.length === 5 && r.days.every((d) => d < 5) ? 'în zilele lucrătoare' : r.days.map((d) => DAYS[d] ?? '').join(', ');
  if (r.type === 'week') return r.times === 1 ? 'o dată pe săptămână' : `de ${r.times} ori pe săptămână`;
  return r.type === 'night' ? 'înaintea turelor de noapte' : r.type === 'free' ? 'în zilele fără tură' : 'zilnic';
}

function curve(values: number[]): string {
  const list = values.slice(-120), n = Math.max(1, list.length - 1), path = list.map((v, i) => `${i ? 'L' : 'M'}${((i / n) * 320).toFixed(1)} ${(96 - v * 88).toFixed(1)}`).join('');
  return `<svg class="curve" viewBox="0 0 320 100" preserveAspectRatio="none" aria-hidden="true"><path class="base" d="M0 96H320"/><path class="fill" d="${path}L320 96L0 96Z"/><path class="wire" pathLength="1" d="${path}"/></svg>`;
}
const source = (s: Pick<Seed, 'source' | 'link'>) => (s.link ? `<a class="source" href="${s.link}" target="_blank" rel="noopener">${esc(s.source)}</a>` : '');
const proof = (s: Seed) => `<p class="proof"><span class="dots" aria-hidden="true">${[1, 2, 3].map((n) => `<i class="${n <= s.proof ? 'on' : ''}"></i>`).join('')}</span>${PROOFS[s.proof]}</p>`;

function valueBox(h: Habit, k: DayKey): string {
  if (h.kind === 'check') return '';
  const goal = goalOn(h, k), v = markOf(h, k, state)?.v ?? 0, step = h.kind === 'time' ? 5 : goal >= 1000 ? 500 : 1, data = `data-act="value" data-id="${h.id}" data-day="${k}"`;
  return `<div class="stepper" data-own><button class="round" ${data} data-to="${Math.max(0, v - step)}" aria-label="Mai puțin">${ICON.minus}</button><label><input type="text" inputmode="numeric" data-change="value" data-id="${h.id}" data-day="${k}" value="${v || ''}" placeholder="0" aria-label="${esc(h.name)}"><span>din ${num(goal)} ${esc(h.unit)}</span></label><button class="round" ${data} data-to="${v + step}" aria-label="Mai mult">${ICON.plus}</button></div>`;
}
/** Five weeks back, every day of them to be corrected with a tap. */
function past(h: Habit, now: DayKey): string {
  const first = add(monday(now), -28);
  return `<div class="past" style="--c:var(--a${h.area})">${DAY_LETTERS.map((d) => `<em aria-hidden="true">${d}</em>`).join('')}${Array.from({ length: 35 }, (_, i) => {
    const k = add(first, i), l = look(h, k, state);
    return alive(h, k) && k <= now && (asks(h, k, state) || kept(l)) ? pearl(l, h.area, `${h.name}, ${longDate(k)}`, `data-act="tick" data-id="${h.id}" data-day="${k}"`) : `<span class="cell ${k > now ? 'ahead' : 'none'}"><i></i></span>`;
  }).join('')}</div>`;
}

/** The four steps, the one it stands on, what to do there and what brings the next. */
function stageHtml(h: Habit, now: DayKey): string {
  const s = standing(h, now, state);
  return `<section class="part"><h3>Treapta: ${STAGES[s.at]}</h3><ol class="stage-line" aria-label="Treptele unui obicei">${STAGES.map((name, i) => `<li class="${i < s.at ? 'was' : i === s.at ? 'on' : ''}"${i === s.at ? ' aria-current="step"' : ''}><i></i><span>${name}</span></li>`).join('')}</ol><p class="${s.back ? 'lead warn' : 'lead'}">${esc(s.now)}</p><p class="hint">${esc(s.next)} <button class="link" data-act="guide" data-id="obicei">Ghidul obiceiurilor</button></p></section>`;
}

function habitHtml(id: string, day: DayKey): string {
  const h = state.habits.find((x) => x.id === id), now = today();
  if (!h) return '<h2>Obiceiul nu mai e în listă</h2>';
  const shape = shapeOf(day, state), l = look(h, day, state), seed = seedFor(h.seed), line = strengths(h, now, state), firm = Math.round((line.at(-1) ?? 0) * 100), run = streak(h, now, state), month = rate(h, add(now, -30), now, now, state);
  const off = isPaused(h, now), goal = goalOn(h, day), v = markOf(h, day, state)?.v ?? 0, said = `data-id="${h.id}" data-day="${day}"`, when = near(day, now);
  const head = `<header class="title"><div><h2>${esc(h.name)}</h2><p>${upper(rhythmText(h.rhythm))}, ${h.at !== null ? `la ${clock(h.at)}` : h.ahead !== null ? `${beforeSleep(h.ahead)}, azi la ${clock(hourOf(h, shape))}` : MOMENT_NAMES[h.moment]}</p></div>${h.until || off ? '' : pearl(l, h.area, `${h.name}, ${when}`, `data-act="tick" ${said}`, goal ? Math.min(1, v / goal) : 0)}</header>`;
  const now1 = off ? `<p class="lead">E pe pauză. Tot ce ai strâns rămâne.</p><button class="wide" data-act="resume" data-id="${h.id}">Îl reiau azi</button>`
    : h.until ? `<p class="lead">E scos din listă din ${longDate(h.until)}.</p><button class="wide" data-act="h-again" data-id="${h.id}">Îl reiau azi</button>`
      : `${valueBox(h, day)}<div class="acts">${h.kind === 'time' && !kept(l) && day === now ? `<button class="pill full" data-act="start" data-type="habit" data-id="${h.id}" data-long="${Math.max(1, goal - v)}">Pornește cronograful</button>` : ''}${isEasy(h, day, state) ? `<button class="pill${l === 'done' ? ' on' : ''}" aria-pressed="${l === 'done'}" data-act="full" ${said}>Am făcut tot</button>` : `<button class="pill${l === 'small' ? ' on' : ''}" aria-pressed="${l === 'small'}" data-act="small" ${said}>Varianta scurtă</button>`}<button class="pill${l === 'skip' ? ' on' : ''}" aria-pressed="${l === 'skip'}" data-act="skip" ${said}>Nu ${when}</button></div><p class="hint">Varianta scurtă: ${esc(lower(h.small))}. „Nu ${when}” nu rupe seria.</p>`;
  const figures = `<div class="figures"><div><b>${num(run.now)}</b><span>${run.weeks ? (run.now === 1 ? 'săptămână' : 'săptămâni') : run.now === 1 ? 'zi' : 'zile'} la rând</span></div><div><b>${num(run.best)}</b><span>cel mai lung șir</span></div><div><b>${month.due ? Math.round((month.done / month.due) * 100) : 0}%</b><span>în 30 de zile</span></div></div>`;
  const firmness = lately(h, now, 3, state).length < 3 ? '' : `<section class="part"><h3>Cât de format e: ${firm}%</h3>${curve(line)}<p class="hint">Un obicei se formează în vreo două luni, cu diferențe mari de la om la om. O zi ratată coboară linia doar puțin. <a class="source" href="https://pubmed.ncbi.nlm.nih.gov/39685110/" target="_blank" rel="noopener">Singh și colab., 2024</a></p></section>`;
  const why = seed ? `<section class="part"><h3>De ce merită</h3><p>${esc(seed.why)}</p>${proof(seed)}${source(seed)}</section><section class="part"><h3>Cum îl faci mai ușor</h3><ul class="notes">${seed.how.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>` : '';
  return `${head}${now1}${figures}${h.until || off ? '' : stageHtml(h, now)}${firmness}<section class="part"><h3>Ultimele cinci săptămâni</h3>${past(h, now)}</section>${why}<details class="part fold"><summary><h3>Schimbă</h3>${ICON.down}</summary>${editHtml(h, hourOf(h, shape))}</details>`;
}
export const habitSheet = (id: string, day: DayKey = today()) => openSheet(() => habitHtml(id, day));

function editHtml(h: Habit, hour: number): string {
  const id = `data-id="${h.id}"`, r = h.rhythm, goal = h.goals.at(-1)?.[1] ?? 1, ahead = h.ahead ?? seedOf(h.seed)?.ahead;
  const rhythms: [string, string][] = [['daily', 'Zilnic'], ['days', 'În anumite zile'], ['week', 'De câteva ori pe săptămână']];
  if (state.shiftWork) rhythms.push(['free', 'Doar în zile libere'], ['night', 'Înaintea nopților']);
  const more = r.type === 'days' ? `<div class="chips week">${DAYS.map((d, i) => `<button class="chip${r.days.includes(i) ? ' on' : ''}" aria-pressed="${r.days.includes(i)}" aria-label="${d}" data-act="h-day" ${id} data-to="${i}">${DAY_LETTERS[i]}</button>`).join('')}</div>`
    : r.type === 'week' ? `<div class="chips week">${[1, 2, 3, 4, 5, 6].map((n) => chip(String(n), r.times === n, `data-act="h-times" ${id} data-to="${n}"`)).join('')}</div>` : '';
  return `${field('Nume', `<input type="text" maxlength="60" data-change="h-name" ${id} value="${esc(h.name)}">`)}
${h.kind === 'check' ? '' : field(`Ținta, în ${h.unit === 'min' ? 'minute' : esc(h.unit)}`, `<input type="text" inputmode="numeric" data-change="h-goal" ${id} value="${goal}">`)}
${field('Când', `<div class="chips">${ahead ? chip(upper(beforeSleep(ahead)), h.at === null && h.ahead !== null, `data-act="h-ahead" ${id} data-to="${ahead}"`) : ''}${MOMENTS.map((m) => chip(upper(MOMENT_NAMES[m]), h.at === null && h.ahead === null && h.moment === m, `data-act="h-moment" ${id} data-to="${m}"`)).join('')}<label class="chip${h.at === null ? '' : ' on'}">${h.at === null ? 'La o oră fixă' : `La ${clock(h.at)}`}<input type="time" data-change="h-at" ${id} value="${clock(h.at ?? hour)}" aria-label="Ora obiceiului"></label></div>`)}
${field('Cât de des', `<div class="chips">${rhythms.map(([to, label]) => chip(label, r.type === to, `data-act="h-rhythm" ${id} data-to="${to}"`)).join('')}</div>${more}`)}
${field('Legat de ce', `<input type="text" maxlength="120" data-change="h-cue" ${id} value="${esc(h.cue)}" placeholder="După ce anume îl faci">`)}
${field('Varianta scurtă, pentru zile grele', `<input type="text" maxlength="120" data-change="h-small" ${id} value="${esc(h.small)}">`)}
${field('Culoarea', `<div class="chips">${AREAS.map((a, i) => (isArea(i) ? chip(a, h.area === i, `data-act="h-area" ${id} data-to="${i}"`, i) : '')).join('')}</div>`)}
<div class="acts end"><button class="pill" data-act="pause" ${id}>Pune-l pe pauză</button><button class="pill" data-act="end" ${id}>Scoate-l din listă</button></div>`;
}

// ---- the catalogue
export function seedSheet(id: string): void {
  openSheet(() => {
    const s = seedFor(id), have = state.habits.some((h) => h.seed === id && !h.until);
    if (!s) return '';
    return `<header class="title"><div><h2>${esc(s.name)}</h2><p>${esc(s.line)}</p></div></header>${proof(s)}<section class="part"><p>${esc(s.why)}</p>${source(s)}</section><section class="part"><h3>Cum începi</h3><ul class="notes"><li>${upper(rhythmText(s.rhythm))}${s.kind === 'check' ? '' : `, ${num(s.start)} ${esc(s.unit ?? '')}`}, ${s.ahead ? beforeSleep(s.ahead) : MOMENT_NAMES[s.moment]}.</li><li>Legat de ceva ce faci deja: ${esc(lower(s.cue))}.</li><li>În zile grele: ${esc(lower(s.small))}.</li>${s.how.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section><p class="hint">Ajută la: ${s.aims.map((a) => AIM_NAMES[a]).join(', ')}.</p>${have ? '<p class="lead">E deja în lista ta.</p>' : `<button class="wide" data-act="begin" data-id="${s.id}">Îl încep azi</button>`}`;
  });
}
export function catalogueSheet(): void {
  openSheet(() => {
    const mine = new Set(state.habits.filter((h) => !h.until).map((h) => h.seed));
    const row = (s: Seed) => `<li class="seed" data-key="c:${s.id}"><button class="line" data-act="seed" data-id="${s.id}"><span><b>${esc(s.name)}</b><small>${esc(s.line)}</small></span></button>${mine.has(s.id) ? '<small class="have">Îl ai</small>' : `<button class="pill" data-act="begin" data-id="${s.id}">Adaugă</button>`}</li>`;
    return `<header class="title"><div><h2>Toate obiceiurile</h2><p>Așezate după cât de bune sunt dovezile. Apasă pe unul ca să vezi ce a găsit studiul.</p></div></header>${[3, 2, 1, 0].map((p) => { const list = CATALOGUE.filter((s) => s.proof === p).map((s) => told(s, state.shiftWork)); return list.length ? `<section class="part"><h3>${PROOFS[p] ?? ''}</h3><ul class="rows">${list.map(row).join('')}</ul></section>` : ''; }).join('')}<section class="part"><h3>Ce am lăsat pe dinafară</h3><ul class="notes">${LEFT_OUT.map(([name, why]) => `<li><b>${esc(name)}.</b> ${esc(why)}</li>`).join('')}</ul></section>`;
  });
}

// ---- one made by hand
interface Draft { name: string; area: Area; kind: Kind; goal: number; moment: Moment; rhythm: Rhythm }
const blank = (name = ''): Draft => ({ name, area: 4, kind: 'check', goal: 10, moment: 'evening', rhythm: { type: 'daily' } });
let draft = blank();
const KINDS: [Kind, string][] = [['check', 'Făcut sau nu'], ['time', 'Minute'], ['count', 'De câte ori']];
const TIMES: [number, string][] = [[0, 'Zilnic'], [2, 'De 2 ori pe săptămână'], [3, 'De 3 ori pe săptămână'], [5, 'De 5 ori pe săptămână']];
export function ownSheet(name = ''): void {
  draft = blank(name);
  openSheet(() => `<header class="title"><div><h2>Un obicei al tău</h2><p>Mic, legat de ceva ce faci deja, ușor de bifat.</p></div></header>
${field('Nume', `<input type="text" maxlength="60" data-input="own-name" value="${esc(draft.name)}" placeholder="De exemplu, chitară">`)}
${field('Cum îl bifezi', `<div class="chips">${KINDS.map(([k, label]) => chip(label, draft.kind === k, `data-act="own-set" data-kind="${k}"`)).join('')}</div>`)}
${draft.kind === 'check' ? '' : field(draft.kind === 'time' ? 'Câte minute' : 'De câte ori pe zi', `<input type="text" inputmode="numeric" data-input="own-goal" value="${draft.goal}">`)}
${field('Când', `<div class="chips">${MOMENTS.map((m) => chip(upper(MOMENT_NAMES[m]), draft.moment === m, `data-act="own-set" data-moment="${m}"`)).join('')}</div>`)}
${field('Cât de des', `<div class="chips">${TIMES.map(([n, label]) => chip(label, n ? draft.rhythm.type === 'week' && draft.rhythm.times === n : draft.rhythm.type === 'daily', `data-act="own-set" data-times="${n}"`)).join('')}${state.shiftWork ? chip('Doar în zile libere', draft.rhythm.type === 'free', 'data-act="own-set" data-free="1"') : ''}</div>`)}
${field('Culoarea', `<div class="chips">${AREAS.map((a, i) => (isArea(i) ? chip(a, draft.area === i, `data-act="own-set" data-area="${i}"`, i) : '')).join('')}</div>`)}
<button class="wide" data-act="own-save">Îl încep azi</button>`, name ? {} : { focus: 'input' });
}

// ---- what the taps do
const find = (d: DOMStringMap) => state.habits.find((h) => h.id === d['id']);
const dayOf = (d: DOMStringMap): DayKey => (isKey(d['day']) ? d['day'] : today());
const clockOf = (d: DOMStringMap) => (dayOf(d) === today() ? minute() : undefined);
const isMoment = (v: string | undefined): v is Moment => MOMENTS.some((m) => m === v);
const isKind = (v: string | undefined): v is Kind => v === 'check' || v === 'time' || v === 'count';
const digits = (v: string) => Number(v.replace(/[^\d]/g, ''));

export const habitActs: Record<string, (d: DOMStringMap) => void> = {
  habit(d) { habitSheet(d['id'] ?? '', dayOf(d)); },
  value(d) { const h = find(d); if (h) { haptic(); act(() => setValue(h, dayOf(d), Number(d['to']), state, clockOf(d))); } },
  skip(d) { const h = find(d); if (h) act(() => setSpecial(h, dayOf(d), 'skip', state)); },
  small(d) { const h = find(d); if (h) { haptic(true); act(() => setSpecial(h, dayOf(d), 'small', state, clockOf(d))); } },
  /** On a day when the short version is enough, the whole one is said on purpose. */
  full(d) { const h = find(d); if (h) { haptic(true); act(() => { if (look(h, dayOf(d), state) === 'small') setSpecial(h, dayOf(d), 'small', state); tick(h, dayOf(d), state, clockOf(d)); }); } },
  seed(d) { seedSheet(d['id'] ?? ''); },
  catalogue: catalogueSheet,
  begin(d) { haptic(true); closeSheet(); act(() => begin(d['id'] ?? '', today(), state), (h) => `${h?.name ?? 'Obiceiul'} începe azi`); },
  'h-again'(d) { const h = find(d); if (h) act(() => { const last = h.until; h.until = null; if (last && add(last, 1) < today()) h.paused.push([add(last, 1), add(today(), -1)]); }, `${h.name}: reluat`); },
  pause(d) { const h = find(d); if (h) { closeSheet(); act(() => pause(h, today()), `${h.name}: pe pauză`); } },
  resume(d) { const h = find(d); if (h) act(() => resume(h, today()), `${h.name}: reluat`); },
  end(d) { const h = find(d); if (h) { closeSheet(); act(() => end(h, today(), state), `${h.name}: scos din listă`); } },
  'h-moment'(d) { const h = find(d), to = d['to']; if (h && isMoment(to)) act(() => { h.moment = to; h.at = null; h.ahead = null; }); },
  'h-ahead'(d) { const h = find(d), n = Number(d['to']); if (h && n > 0) act(() => { h.at = null; h.ahead = n; }); },
  'h-area'(d) { const h = find(d), to = Number(d['to']); if (h && isArea(to)) act(() => { h.area = to; }); },
  'h-times'(d) { const h = find(d), n = Number(d['to']); if (h) act(() => { h.rhythm = { type: 'week', times: clamp(n, 1, 7) }; }); },
  'h-day'(d) {
    const h = find(d), n = Number(d['to']);
    if (h?.rhythm.type !== 'days') return;
    const { days } = h.rhythm, next = days.includes(n) ? days.filter((x) => x !== n) : [...days, n].sort((a, b) => a - b);
    if (next.length) act(() => { h.rhythm = next.length === 7 ? { type: 'daily' } : { type: 'days', days: next }; });
  },
  'h-rhythm'(d) { const h = find(d), to = d['to']; if (h) act(() => { h.rhythm = to === 'days' ? { type: 'days', days: [0, 2, 4] } : to === 'week' ? { type: 'week', times: 3 } : to === 'free' ? { type: 'free' } : to === 'night' ? { type: 'night' } : { type: 'daily' }; }); },
  own() { ownSheet(); },
  'own-set'(d) {
    const { kind, moment, times } = d, area = Number(d['area'] ?? NaN);
    if (isKind(kind)) { draft.kind = kind; draft.goal = kind === 'count' ? 3 : 10; }
    if (isMoment(moment)) draft.moment = moment;
    if (times !== undefined) draft.rhythm = Number(times) ? { type: 'week', times: Number(times) } : { type: 'daily' };
    if (d['free'] !== undefined) draft.rhythm = { type: 'free' };
    if (isArea(area)) draft.area = area;
    render();
  },
  'own-save'() {
    const name = draft.name.trim(), k = today(), { area, kind, moment, rhythm } = draft, goal = kind === 'check' ? 1 : clamp(Math.round(draft.goal) || 1, 1, 100000);
    if (!name) { document.querySelector<HTMLInputElement>('[data-input=own-name]')?.focus(); return; }
    haptic(true); closeSheet();
    act(() => { state.habits.push({ id: newId(), seed: null, name, area, kind, unit: kind === 'time' ? 'min' : kind === 'count' ? 'ori' : '', goals: [[k, goal]], small: kind === 'time' ? 'Două minute' : 'O singură dată', cue: '', moment, at: null, ahead: null, rhythm, avoid: false, since: k, until: null, paused: [] }); }, `${name} începe azi`);
  },
};
export const habitChanges: Record<string, (d: DOMStringMap, value: string) => void> = {
  value(d, v) { const h = find(d); if (h) act(() => setValue(h, dayOf(d), digits(v), state, clockOf(d))); },
  'h-name'(d, v) { const h = find(d); if (h && v.trim()) act(() => { h.name = v.trim().slice(0, 60); }); },
  'h-goal'(d, v) { const h = find(d), n = digits(v); if (h && n > 0) act(() => setGoal(h, clamp(n, 1, 100000), today())); },
  'h-cue'(d, v) { const h = find(d); if (h) act(() => { h.cue = v.trim().slice(0, 120); }); },
  'h-small'(d, v) { const h = find(d); if (h && v.trim()) act(() => { h.small = v.trim().slice(0, 120); }); },
  'h-at'(d, v) { const h = find(d), [a, b] = v.split(':').map(Number); if (h && a !== undefined && b !== undefined && Number.isFinite(a + b)) act(() => { h.at = a * 60 + b; }); },
};
export const habitInputs: Record<string, (value: string) => void> = { 'own-name'(v) { draft.name = v; }, 'own-goal'(v) { draft.goal = digits(v); } };
