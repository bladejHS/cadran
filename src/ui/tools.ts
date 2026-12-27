/* The tools: small methods with a study behind them, each one a tap away. */
import { addItem } from '../logic/acts.ts';
import { addGoal, addPlan, openGoals } from '../logic/goals.ts';
import { MATRIX_SOURCE } from '../logic/matrix.ts';
import { behind } from '../logic/plan.ts';
import { areaOf, understand, USUAL } from '../logic/say.ts';
import { count } from '../logic/time.ts';
import { act, go, render, state, today, ui } from './core.ts';
import { esc, haptic } from './dom.ts';
import { breathe } from './focus.ts';
import { chip, field, head, ICON, source } from './parts.ts';
import { planActs } from './plan.ts';
import { planLine } from './goals.ts';
import { closeSheet, openSheet } from './sheet.ts';
import { showMatrix } from './tasks.ts';
import { behindSheet } from './things.ts';

const IF_THEN: [string, string] = ['Gollwitzer și Sheeran, 2006', 'https://doi.org/10.1016/S0065-2601(06)38002-1'];
const WOOP: [string, string] = ['Oettingen și colab., 2015', 'https://doi.org/10.1002/ejsp.2090'];
const PLAN_DONE: [string, string] = ['Masicampo și Baumeister, 2011', 'https://doi.org/10.1037/a0024192'];
const BED_LIST: [string, string] = ['Scullin și colab., 2018', 'https://pubmed.ncbi.nlm.nih.gov/29058942/'];

interface Tool { name: string; line: string; icon: string; data: string; source?: [string, string]; tone: number }
function tools(): Tool[] {
  const k = today(), late = behind(k, state).length;
  return [
    { name: 'Focus', line: 'Cronograful pentru un singur lucru, cu pauza după el.', icon: ICON.focus, data: 'data-act="go" data-to="focus"', tone: 3 },
    { name: 'Respirație', line: 'Cinci minute cu expirația lungă. Liniștește repede corpul.', icon: ICON.breath, data: 'data-act="breathe"', tone: 4 },
    { name: 'Urgent și important', line: 'Patru cutii: ce faci acum, ce programezi, ce scurtezi, ce lași.', icon: ICON.matrix, data: 'data-act="tool-matrix"', source: MATRIX_SOURCE, tone: 0 },
    { name: 'WOOP', line: 'Dorință, rezultat, obstacol, plan. Pentru un lucru greu pe care îl tot amâni.', icon: ICON.wand, data: 'data-act="woop"', source: WOOP, tone: 2 },
    { name: 'Dacă–atunci', line: 'Hotărăști dinainte ce faci când apare momentul greu.', icon: ICON.branch, data: 'data-act="plans"', source: IF_THEN, tone: 2 },
    { name: 'Cele trei de azi', line: 'Cel mult trei lucruri care fac ziua bună, oricum ar merge restul.', icon: ICON.top, data: `data-act="tops" data-day="${k}"`, tone: 0 },
    { name: 'Așază-mi ziua', line: 'Pune ce nu are oră în golurile zilei, după cât îți ia de obicei.', icon: ICON.calendar, data: 'data-act="tool-arrange"', source: ['Buehler și colab., 1994', 'https://doi.org/10.1037/0022-3514.67.3.366'], tone: 1 },
    { name: 'Golește-ți mintea', line: 'Tot ce îți umblă prin cap, scris într-un loc și pus în plan.', icon: ICON.inbox, data: 'data-act="dump"', source: PLAN_DONE, tone: 5 },
    { name: 'Închide ziua', line: 'Două minute seara: ce a mers, ce muți, cele trei de mâine.', icon: ICON.moon, data: 'data-act="night"', source: BED_LIST, tone: 4 },
    { name: 'Rămase din urmă', line: late ? `${count(late, 'lucru', 'lucruri')} de așezat: azi, mâine sau deloc.` : 'Nimic rămas din urmă acum.', icon: ICON.inbox, data: 'data-act="tool-behind"', tone: 0 },
    { name: 'Bilanțul săptămânii', line: 'Ce a ținut, ce nu și ce schimbi, cu un singur gest.', icon: ICON.review, data: 'data-act="go" data-to="bilant"', tone: 1 },
    { name: 'Luna și turele', line: state.shiftWork ? 'Turele pictate cu degetul sau aduse dintr-un calendar.' : 'Luna întreagă, cu ce ai pus în fiecare zi.', icon: ICON.shifts, data: 'data-act="month"', tone: 5 },
    { name: 'Alarme în Calendar', line: 'Ce are oră în următoarele două săptămâni, ca alarme în calendarul telefonului.', icon: ICON.bell, data: 'data-act="ics"', tone: 3 },
    { name: 'O copie a datelor', line: 'Un fișier cu tot ce e în aplicație, de pus la loc oricând.', icon: ICON.save, data: 'data-act="export"', tone: 5 },
  ];
}

export function toolsHtml(): string {
  return `${head('Unelte', 'Metode scurte, cu un studiu în spatele fiecăreia')}
<ul class="tool-grid">${tools().map((t, i) => `<li data-key="tool:${i}"><button class="tool" ${t.data} style="--c:var(--a${t.tone})"><span class="ic">${t.icon}</span><span><b>${t.name}</b><small>${esc(t.line)}</small></span></button>${t.source ? `<p class="tool-source">${source(...t.source)}</p>` : ''}</li>`).join('')}</ul>`;
}

// ---- WOOP
interface Woop { wish: string; outcome: string; obstacle: string; plan: string; goal: string }
let woop: Woop = { wish: '', outcome: '', obstacle: '', plan: '', goal: 'new' };
export function woopSheet(goal = ''): void {
  const g = state.goals.find((x) => x.id === goal);
  woop = g?.woop ? { ...g.woop, goal: g.id } : { wish: g?.name ?? '', outcome: '', obstacle: '', plan: '', goal: g ? g.id : 'new' };
  openSheet(() => {
    const live = openGoals(state), box = (n: string, label: string, v: string, hint: string) => field(label, `<textarea rows="2" maxlength="300" data-input="w-${n}" placeholder="${hint}">${esc(v)}</textarea>`);
    return `<header class="title"><div><h2>WOOP</h2><p>Patru întrebări, cinci minute. Ce contează e să te gândești întâi la ce iese bine, apoi la ce stă în cale.</p></div></header>
${box('wish', 'Dorința: ceva greu, dar posibil', woop.wish, 'Ce vrei să atingi')}
${box('outcome', 'Cel mai bun rezultat', woop.outcome, 'Cum ar fi când e gata? Imaginează-ți-l')}
${box('obstacle', 'Obstacolul din tine', woop.obstacle, 'Ce anume te-ar putea opri')}
${box('plan', 'Planul', woop.plan, 'Ce faci chiar atunci când apare')}
${field('Unde îl păstrez', `<div class="chips">${chip('Un obiectiv nou', woop.goal === 'new', 'data-act="w-goal" data-id="new"')}${live.map((x) => chip(x.name, woop.goal === x.id, `data-act="w-goal" data-id="${x.id}"`)).join('')}${chip('Doar planul', woop.goal === '', 'data-act="w-goal" data-id=""')}</div>`)}
<button class="wide" data-act="w-save">Păstrează</button><p class="hint">Obstacolul și planul devin un plan dacă–atunci. ${source(...WOOP)}</p>`;
  }, { focus: 'textarea' });
}

// ---- the plans that say what to do when
export function plansSheet(): void {
  openSheet(() => {
    const list = [...state.plans].reverse(), name = (id: string | null) => state.goals.find((g) => g.id === id)?.name;
    return `<header class="title"><div><h2>Dacă–atunci</h2><p>Hotărăști dinainte ce faci în clipa grea, ca atunci să nu mai fie nimic de hotărât.</p></div></header>
<form class="ifthen-form" data-form="plan" data-goal=""><input type="text" name="when" maxlength="200" autocomplete="off" placeholder="Dacă…" aria-label="Dacă"><input type="text" name="then" maxlength="200" autocomplete="off" enterkeyhint="done" placeholder="atunci…" aria-label="Atunci"><button class="pill" type="submit">Păstrează planul</button></form>
${list.length ? `<ul class="plans">${list.map((p) => `<li data-key="pl:${p.id}"><span>${planLine(p.when, p.then)}${name(p.goal) ? `<small>${esc(name(p.goal) ?? '')}</small>` : ''}</span><button class="round" data-act="plan-drop" data-id="${p.id}" aria-label="Scoate planul">${ICON.close}</button></li>`).join('')}</ul>` : '<ul class="notes"><li>Dacă vin acasă după o tură de noapte, atunci mă culc întâi și fac lista după.</li><li>Dacă iau telefonul în pat, atunci îl pun pe noptieră cu ecranul în jos.</li><li>Dacă mi se face poftă de dulce seara, atunci beau un pahar de apă și aștept zece minute.</li></ul>'}
<p class="hint">${source(...IF_THEN)}</p>`;
  });
}

// ---- everything out of the head
let dump = '';
const lines = () => dump.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 40);
const dumpCount = () => { const n = lines().length; return n ? `${count(n, 'lucru', 'lucruri')} de pus în plan` : 'Câte un lucru pe rând. Ziua și ora, dacă le știi, le înțeleg din scris.'; };
export function dumpSheet(): void {
  dump = '';
  openSheet(() => `<header class="title"><div><h2>Golește-ți mintea</h2><p>Scrie tot ce îți umblă prin cap. Ce are zi intră în ziua aceea, restul așteaptă în plan până îl așezi.</p></div></header>
<textarea rows="8" maxlength="4000" data-input="dump" placeholder="Sun la bancă mâine la 10&#10;Cadou pentru ziua lui Mihai&#10;Revizia mașinii" aria-label="Tot ce ai în minte">${esc(dump)}</textarea>
<p class="hint" id="dump-count">${dumpCount()}</p>
<button class="wide" data-act="dump-save">Pune-le în plan</button>
<p class="hint">Un plan scris pentru ce e neterminat oprește gândurile care se tot întorc; o listă scrisă seara ajută la adormit. ${source(...PLAN_DONE)} ${source(...BED_LIST)}</p>`, { focus: 'textarea' });
}

const empty = (selector: string) => { document.querySelector<HTMLElement>(selector)?.focus(); };
export const toolActs: Record<string, (d: DOMStringMap, node: HTMLElement, ev: MouseEvent) => void> = {
  go(d) { const to = d['to']; if (to) go(to); },
  'tool-matrix'() { showMatrix(); haptic(); if (location.hash === '#/sarcini') render(); else go('sarcini'); },
  'tool-behind'() { behindSheet(); },
  'tool-arrange'(d, node, ev) { ui.day = today(); ui.ghosts = []; go('plan'); planActs['arrange']?.(d, node, ev); },
  breathe() { breathe(); },
  woop(d) { woopSheet(d['goal'] ?? ''); },
  plans() { plansSheet(); },
  dump() { dumpSheet(); },
  'w-goal'(d) { woop.goal = d['id'] ?? ''; haptic(); render(); },
  'w-save'() {
    const w = { wish: woop.wish.trim(), outcome: woop.outcome.trim(), obstacle: woop.obstacle.trim(), plan: woop.plan.trim() };
    if (!w.wish) { empty('[data-input=w-wish]'); return; }
    if (!w.obstacle) { empty('[data-input=w-obstacle]'); return; }
    if (!w.plan) { empty('[data-input=w-plan]'); return; }
    const k = today(), old = state.goals.find((g) => g.id === woop.goal), fresh = woop.goal === 'new';
    haptic(true); closeSheet();
    act(() => {
      const g = old ?? (fresh ? addGoal({ name: w.wish.slice(0, 120), area: 0, why: w.outcome, due: null, measure: null, steps: [] }, k, state) : null);
      if (g) g.woop = w;
      addPlan(w.obstacle, w.plan, g?.id ?? null, state, Date.now());
      return g;
    }, (g) => (g ? `${g.name}: WOOP păstrat, cu planul lui` : 'Planul dacă–atunci e păstrat'));
  },
  'dump-save'() {
    const list = lines(), k = today();
    if (!list.length) { empty('[data-input=dump]'); return; }
    let dated = 0;
    haptic(true); closeSheet();
    act(() => {
      for (const words of list) {
        const x = understand(words, k), area = x.area ?? areaOf(words) ?? 0;
        if (x.day) dated++;
        addItem({ name: x.name || words, area, day: x.day, at: x.day ? x.at : null, long: x.long ?? USUAL[area], repeat: x.day ? x.repeat : null }, false, state);
      }
    }, () => `${count(list.length, 'lucru pus', 'lucruri puse')} în plan${dated && dated < list.length ? `: ${dated} cu zi, ${list.length - dated} în așteptare` : dated ? '' : ', în așteptare'}`);
  },
};
export const toolInputs: Record<string, (value: string) => void> = {
  'w-wish'(v) { woop.wish = v; }, 'w-outcome'(v) { woop.outcome = v; }, 'w-obstacle'(v) { woop.obstacle = v; }, 'w-plan'(v) { woop.plan = v; },
  dump(v) { dump = v; const said = document.getElementById('dump-count'); if (said) said.textContent = dumpCount(); },
};
