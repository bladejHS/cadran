/* Today: the whole dial, what is on now, one piece of advice, and the day as a list by the hour. */
import { tap, toggleItem, wakeAt } from '../logic/acts.ts';
import { notes, report } from '../logic/coach.ts';
import { chores, dayScore, goalOn, isPaused, kept, look, reserve, type Chore } from '../logic/habits.ts';
import { reading } from '../logic/now.ts';
import { behind, slots, waiting, type Slot } from '../logic/plan.ts';
import { closingAt, shapeOf } from '../logic/rhythm.ts';
import { reaches } from '../logic/rota.ts';
import { sun } from '../logic/sky.ts';
import { add, clock, DAY, longDate, monday, num, span, upper, weekday, type DayKey } from '../logic/time.ts';
import { COUNTER, COUNTER_R, spotOf, type Spot } from '../dial/stage.ts';
import { act, minute, render, state, today, ui } from './core.ts';
import { esc, haptic } from './dom.ts';
import { enamel, ICON, lower, pearl, ringOf } from './parts.ts';

/** A round place on the dial that can be touched, given in radii from its centre. */
export function hot(spot: Spot, x: number, y: number, size: number, tag: 'a' | 'button', label: string, data: string): string {
  const d = Math.max(48, size * 2 * spot.r);
  return `<${tag} class="hot" style="left:calc(50% + ${(x * spot.r - d / 2).toFixed(1)}px);top:${(spot.y - y * spot.r - d / 2).toFixed(1)}px;width:${d.toFixed(1)}px;height:${d.toFixed(1)}px" aria-label="${esc(label)}" ${data}></${tag}>`;
}

const shiftLine = (k: DayKey): string => {
  const { shift } = shapeOf(k, state), [rise, set] = sun(k, state.city);
  if (shift) return `${shift.name}, ${clock(shift.from)}–${clock(shift.to)}`;
  return state.shiftWork ? (reaches(k, state) ? 'Zi liberă' : 'Nicio tură pusă') : `Soare de la ${clock(rise)} la ${clock(set)}`;
};

export function readingHtml(m: number, live: boolean): string {
  const r = reading(today(), m, state, live), play = r.go ? `<button class="play big" data-act="start" data-type="${r.go.type}" data-id="${r.go.id}" data-long="${r.go.long}" aria-label="Pornește cronograful pentru ${esc(r.go.name)}">${ICON.play}</button>` : '';
  return `<div><h2>${live ? '' : `<span class="at">${clock(m)}</span> `}${esc(r.head)}</h2><p>${esc(r.sub)}</p></div>${play}`;
}

// ---- the one card
interface Card { id: string; text: string; more?: string; tone: string; acts: string }
function card(k: DayKey, m: number): Card | null {
  const shape = shapeOf(k, state);
  if (state.habits.some((h) => h.seed === 'somn' && !h.until && !isPaused(h, k)) && state.woke[k] === undefined && m < shape.wake + 300) {
    const now = Math.abs(m - shape.wake) >= 10 && m < shape.wake + 200 ? `<button class="pill" data-act="woke" data-at="${m}">Acum, ${clock(m)}</button>` : '';
    return { id: `wake:${k}`, tone: 'plain', text: 'La ce oră te-ai trezit?', acts: `<button class="pill" data-act="woke" data-at="${shape.wake}">La ${clock(shape.wake)}</button>${now}<label class="pill">Altă oră<input type="time" data-change="woke" value="${clock(shape.wake)}" aria-label="Ora la care te-ai trezit"></label>` };
  }
  if (m >= closingAt(shape) && !state.closed[k]) {
    const late = behind(add(k, 1), state).length + slots(k, state).filter((x) => x.item.repeat && !x.done).length;
    return { id: `close:${k}`, tone: 'plain', text: 'E timpul să închizi ziua.', more: `Două minute: ce a mers, ce ${late ? 'muți' : 'lași'} și cele trei lucruri de mâine.`, acts: '<button class="pill full" data-act="night">Închide ziua</button>' };
  }
  const last = add(monday(k), -7);
  if (weekday(k) < 3 && state.born && state.born < add(monday(k), -2) && !state.said[`review:${last}`]) {
    const r = report(last, k, state);
    if (r.due) return { id: `review:${last}`, tone: 'good', text: `Săptămâna trecută ai ținut ${Math.round(r.share * 100)}% din ce ți-ai propus.`, acts: `<button class="pill full" data-act="review" data-week="${last}">Vezi bilanțul</button><button class="quiet" data-act="dismiss" data-id="review:${last}">Nu acum</button>` };
  }
  const n = notes(k, m, state)[0];
  return n ? { id: n.id, tone: n.tone, text: n.text, acts: `${n.act ? `<button class="pill full" data-act="follow" data-id="${n.id}" data-code="${n.act.code}">${esc(n.act.label)}</button>` : ''}<button class="quiet" data-act="dismiss" data-id="${n.id}">${n.act ? 'Nu acum' : 'Am înțeles'}</button>` } : null;
}

// ---- the list
const unit = (c: Chore) => (c.habit.unit === 'min' ? 'min' : c.habit.unit);
export function choreLine(c: Chore): string {
  const { habit: h } = c, week = c.week ? `${c.week.done} din ${c.week.times} săptămâna asta` : '';
  if (c.look === 'skip') return 'Lăsat pe altă zi';
  if (c.look === 'small') return 'Varianta scurtă';
  if (c.easy && c.look === 'open') return `Azi ajunge atât: ${lower(h.small)}`;
  const value = h.kind === 'check' ? '' : c.look === 'part' ? `${num(c.value)} din ${num(c.goal)} ${unit(c)}` : c.look === 'done' ? `${num(c.value)} ${unit(c)}` : `${num(c.goal)} ${unit(c)}`;
  const then = week || (kept(c.look) ? '' : h.cue);
  return value && then ? `${value}, ${lower(then)}` : value || then;
}
const playFor = (type: 'item' | 'habit', id: string, name: string, long: number) => `<button class="play" data-act="start" data-type="${type}" data-id="${id}" data-long="${long}" aria-label="Pornește cronograful pentru ${esc(name)}">${ICON.play}</button>`;

export function choreRow(c: Chore, k: DayKey, past = false): string {
  const h = c.habit, done = kept(c.look);
  return `<li class="row${done ? ' is-done' : ''}${past && !done ? ' late' : ''}" data-key="h:${h.id}"><button class="line" data-act="habit" data-id="${h.id}"><time>${clock(c.at)}</time><span><b>${esc(h.name)}</b><small>${esc(choreLine(c))}</small></span></button>${h.kind === 'time' && !done && c.look !== 'skip' && h.seed !== 'pui' ? playFor('habit', h.id, h.name, Math.max(1, c.goal - c.value)) : ''}${pearl(c.look, h.area, h.name, `data-act="tick" data-id="${h.id}" data-day="${k}"`, c.goal ? Math.min(1, c.value / c.goal) : 0)}</li>`;
}
const MARK = `<i class="mark" role="img" aria-label="Contează">${ICON.top}</i>`;
export function slotRow(x: Slot, past = false): string {
  const i = x.item, line = [span(x.long), i.repeat ? 'se repetă' : '', i.resume ? `ai rămas la: ${i.resume}` : ''].filter(Boolean).join(', ');
  return `<li class="row${x.done ? ' is-done' : ''}${past && !x.done ? ' late' : ''}" data-key="i:${x.key}"><button class="line" data-act="item" data-id="${i.id}" data-day="${x.day}"><time>${x.at === null ? (x.top >= 0 ? MARK : '') : clock(x.at)}</time><span><b>${x.top >= 0 && x.at !== null ? MARK : ''}${esc(i.name)}</b><small>${esc(line)}</small></span></button>${x.top >= 0 && !x.done ? playFor('item', i.id, i.name, x.long) : ''}${enamel(x.done, i.area, i.name, `data-act="done" data-id="${i.id}" data-day="${x.day}"`)}</li>`;
}

function listHtml(k: DayKey, m: number): string {
  const shape = shapeOf(k, state), all = chores(k, state, shape), things = slots(k, state), resting = ui.resting;
  // on the first day nothing is late yet: the app came after the hour
  const held = k !== state.born;
  const over = (key: string, done: boolean) => done && !resting.has(key);
  const timed: { at: number; html: string }[] = [], loose: string[] = [], first: string[] = [], weekly: string[] = [], finished: { at: number; html: string }[] = [];
  for (const c of all) {
    const key = `h:${c.habit.id}`, html = choreRow(c, k, held && c.at < m - 45);
    if (over(key, kept(c.look) || c.look === 'skip')) finished.push({ at: c.at, html });
    else if (c.week && !c.week.must) weekly.push(html);
    else timed.push({ at: c.at, html });
  }
  for (const x of things) {
    const html = slotRow(x, x.at !== null && x.at + x.long < m);
    if (over(`i:${x.key}`, x.done)) finished.push({ at: x.at ?? DAY, html });
    else if (x.at !== null) timed.push({ at: x.at, html });
    else if (x.top >= 0) first.push(html);
    else loose.push(html);
  }
  timed.sort((a, b) => a.at - b.at);
  const line = `<li class="nowline" data-key="now" aria-hidden="true"><span>${clock(m)}</span></li>`, before = timed.filter((x) => x.at <= m), after = timed.filter((x) => x.at > m);
  const { done, due } = dayScore(k, state), open = things.filter((x) => !x.done), pick = !state.tops[k]?.length && (open.length + waiting(state).length) > 0 && m < closingAt(shape);
  const main = [...first, ...before.map((x) => x.html), ...(before.length && after.length ? [line] : []), ...after.map((x) => x.html), ...loose];
  const none = !all.length && !things.length;
  return `<section class="block"><header><h2>De făcut</h2>${due ? `<p><b data-num="${done}">${done}</b> din ${due}</p>` : ''}</header>
${pick ? `<button class="choose" data-key="pick" data-act="tops">${ICON.top}<span>Alege ce contează azi, cel mult trei lucruri</span></button>` : ''}
${none ? '<p class="empty">Nimic pentru azi. Apasă + și scrie ce ai de făcut.</p>' : main.length ? `<ul class="rows">${main.join('')}</ul>` : `<p class="empty" data-key="clear">Tot ce era de făcut azi e făcut.</p>`}</section>
${weekly.length ? `<section class="block" data-key="weekly"><header><h2>Oricând săptămâna asta</h2></header><ul class="rows">${weekly.join('')}</ul></section>` : ''}
${finished.length ? `<details class="block fold" data-key="finished"><summary><h2>Făcute</h2><p>${finished.length}</p>${ICON.down}</summary><ul class="rows">${finished.sort((a, b) => a.at - b.at).map((x) => x.html).join('')}</ul></details>` : ''}`;
}

export function todayHtml(safeTop: number, drawn: boolean): string {
  const k = today(), m = minute(), spot = spotOf('today', safeTop), { done, due } = dayScore(k, state), held = Math.round(reserve(k, state) * 100), shape = shapeOf(k, state), c = card(k, m);
  const next = shapeOf(add(k, 1), state).wake;
  return `<section class="stage" style="height:${spot.height.toFixed(0)}px"><header class="top"><div><h1>${upper(longDate(k))}</h1><p>${esc(shiftLine(k))}</p></div><a class="round" href="#/setari" aria-label="Setări">${ICON.gear}</a></header>
${drawn ? '' : `<div class="drawn" style="top:${(spot.y - spot.r * 1.06).toFixed(0)}px;width:${(spot.r * 2.12).toFixed(0)}px">${ringOf(k, m, state, '', true)}</div>`}
<div class="hand" id="hand" style="top:${(spot.y - spot.r).toFixed(1)}px;width:${(spot.r * 2).toFixed(1)}px;height:${(spot.r * 2).toFixed(1)}px" role="img" aria-label="Cadranul zilei. ${esc(`${reading(k, m, state, true).head}. ${reading(k, m, state, true).sub}`)}"></div>
${hot(spot, -COUNTER, 0, COUNTER_R, 'a', `Obiceiurile de azi: ${done} din ${due}`, 'href="#/obiceiuri"')}${hot(spot, COUNTER, 0, COUNTER_R, 'a', `Ultimele șapte zile: ${held}%`, 'href="#/bilant"')}${hot(spot, 0, -COUNTER, COUNTER_R, 'button', `Culcare la ${clock(shape.bed)}, trezire la ${clock(next)}`, 'data-act="night"')}</section>
<section class="reading" id="reading" aria-live="off">${readingHtml(m, true)}</section>
${c ? `<section class="note ${c.tone}" data-key="card:${c.id}"><p>${esc(c.text)}</p>${c.more ? `<small>${esc(c.more)}</small>` : ''}<div class="acts">${c.acts}</div></section>` : ''}
${listHtml(k, m)}`;
}

// ---- what a tap does here
/** The row stays where it was until the pearl has landed; only then it goes to the ones that are done. */
export function rest(key: string): void {
  ui.resting.add(key);
  window.setTimeout(() => { ui.resting.delete(key); render(); }, 1100);
}
export const todayActs: Record<string, (d: DOMStringMap, node: HTMLElement) => void> = {
  tick(d) {
    const h = state.habits.find((x) => x.id === d['id']), k = d['day'] ?? today();
    if (!h) return;
    const now = k === today();
    haptic(!kept(look(h, k, state)));
    if (now) rest(`h:${h.id}`);
    act(() => tap(h, k, state, now ? minute() : undefined), (done) => (!done ? `${h.name}: bifa e scoasă` : look(h, k, state) === 'small' ? `${h.name}: varianta scurtă` : `${h.name}: făcut${h.kind === 'check' ? '' : `, ${num(goalOn(h, k))} ${h.unit}`}`));
  },
  done(d) {
    const i = state.items.find((x) => x.id === d['id']), k = d['day'] ?? today();
    if (!i) return;
    haptic(true);
    rest(`i:${i.id}@${k}`);
    act(() => toggleItem(i, k), (done) => (done ? `${i.name}: făcut` : `${i.name}: din nou de făcut`));
  },
  woke(d) { const at = Number(d['at']); haptic(true); act(() => wakeAt(today(), at, state), (how) => (how === 'done' ? `Trezire la ${clock(at)}, la ora ta` : how === 'small' ? `Trezire la ${clock(at)}, aproape de ora ta` : `Trezire la ${clock(at)}`)); },
  dismiss(d) { const id = d['id']; if (id) act(() => { state.said[id] = today(); }); },
};
