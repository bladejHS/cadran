/* The plan: the week as a strip of days, and the chosen day as a track of hours, where things are laid down and dragged. */
import { place } from '../logic/acts.ts';
import { arrange, clashes, freeMinutes, gaps, lanes, slots, waiting, type Slot } from '../logic/plan.ts';
import { shapeOf } from '../logic/rhythm.ts';
import { reaches } from '../logic/rota.ts';
import { add, between, clamp, clock, DAY, DAY_LETTERS, dateOf, longDate, monthName, near, span, upper, weekday, weekFrom, type DayKey } from '../logic/time.ts';
import { act, minute, render, state, today, toast, ui } from './core.ts';
import { EASE, esc, haptic, still } from './dom.ts';
import { dayNumber, enamel, head, ICON } from './parts.ts';
import { badge } from './month.ts';
import { slotRow } from './today.ts';
import { addSheet, itemSheet } from './things.ts';

/** Pixels for a minute on the unrolled ring. */
const PX = 1.06;

function strip(): string {
  const now = today(), week = weekFrom(ui.day);
  return `<div class="strip" id="strip">${week.map((k, i) => {
    const on = k === ui.day, shift = shapeOf(k, state).shift, all = slots(k, state), n = all.length, left = all.filter((x) => !x.done).length;
    const said = `${longDate(k)}${shift ? `, ${shift.name}` : ''}${n ? `, ${n} în plan` : ''}`;
    return `<button class="${on ? 'on' : ''}${k === now ? ' now' : ''}${k < now ? ' gone' : ''}" data-act="day" data-day="${k}" aria-pressed="${on}" aria-label="${esc(said)}"><em>${DAY_LETTERS[i]}</em><b>${dayNumber(k)}</b>${state.shiftWork ? badge(k) : ''}<i class="dots">${Array.from({ length: Math.min(3, n) }, (_, j) => `<i class="${j < n - left ? 'done' : ''}"></i>`).join('')}</i></button>`;
  }).join('')}</div>`;
}

interface Range { from: number; to: number }
function rangeOf(k: DayKey): Range {
  const d = shapeOf(k, state), all = slots(k, state).flatMap((x) => (x.at === null ? [] : [x.at, x.at + x.long]));
  return { from: Math.floor(Math.max(0, Math.min(d.wake - 30, ...all)) / 60) * 60, to: Math.ceil(Math.max(d.bed + 30, ...all) / 60) * 60 };
}
const top = (m: number, r: Range) => `${((m - r.from) * PX).toFixed(1)}px`;

function block(x: Slot, at: number, r: Range, lane: { lane: number; of: number }, m: number, isToday: boolean): string {
  const i = x.item, high = Math.max(27, x.long * PX - 3), low = high < 46, w = 100 / lane.of, past = isToday && at + x.long <= m;
  return `<div class="slab${x.done ? ' done' : past ? ' past' : ''}${low ? ' low' : high < 80 ? ' mid' : ''}${lane.of > 1 ? ' narrow' : ''}" data-key="b:${x.key}" data-slab="${i.id}" data-at="${at}" data-long="${x.long}" style="--c:var(--a${i.area});top:${top(at, r)};height:${high.toFixed(1)}px;left:${(lane.lane * w).toFixed(2)}%;width:calc(${w.toFixed(2)}% - ${lane.of > 1 ? 3 : 0}px)"><button data-act="item" data-id="${i.id}" data-day="${x.day}"><b>${x.top >= 0 ? `<i class="mark" role="img" aria-label="Contează">${ICON.top}</i>` : ''}${esc(i.name)}</b><small>${clock(at)}–${clock(at + x.long)}</small></button>${enamel(x.done, i.area, i.name, `data-act="done" data-id="${i.id}" data-day="${x.day}"`)}<i class="edge" data-edge aria-hidden="true"></i></div>`;
}

function rail(k: DayKey): string {
  const now = today(), m = minute(), isToday = k === now, d = shapeOf(k, state), r = rangeOf(k), timed = slots(k, state).filter((x): x is Slot & { at: number } => x.at !== null);
  const ghosts = ui.ghosts, side = lanes([...timed.map((x) => ({ from: x.at, to: x.at + Math.max(x.long, 26) })), ...ghosts.map((g) => ({ from: g.at, to: g.at + g.long }))]);
  const hours = Array.from({ length: (r.to - r.from) / 60 + 1 }, (_, i) => r.from + i * 60).map((h) => `<time style="top:${top(h, r)}">${clock(h).slice(0, 2)}</time>`).join('');
  const sleep = (a: number, b: number) => { const from = Math.max(a, r.from), to = Math.min(b, r.to); return to > from ? `<div class="sleep" style="top:${top(from, r)};height:${((to - from) * PX).toFixed(1)}px"><span>Somn</span></div>` : ''; };
  const shift = d.shift ? `<div class="shift" style="top:${top(d.shift.from, r)};height:${((Math.min(d.shift.to, r.to) - d.shift.from) * PX).toFixed(1)}px"><span>${esc(d.shift.name)}, ${clock(d.shift.from)}–${clock(d.shift.to)}</span></div>` : '';
  // while the day is being laid out, the proposals say better than a number what fits
  const free = (ghosts.length ? [] : gaps(k, state, isToday ? m : 0, 50)).map((g) => `<span class="gap" style="top:${top(g.from, r)};height:${((g.to - g.from) * PX).toFixed(1)}px">Liber ${span(g.to - g.from)}</span>`).join('');
  const slabs = timed.map((x, i) => block(x, x.at, r, side[i] ?? { lane: 0, of: 1 }, m, isToday)).join('');
  const shades = ghosts.map((g, i) => { const lane = side[timed.length + i] ?? { lane: 0, of: 1 }, it = state.items.find((x) => x.id === g.id); return it ? `<div class="slab ghost${g.long * PX < 49 ? ' low' : ''}" data-key="g:${g.id}" style="--c:var(--a${it.area});top:${top(g.at, r)};height:${Math.max(27, g.long * PX - 3).toFixed(1)}px;left:${(lane.lane * 100) / lane.of}%;width:${100 / lane.of}%"><b>${esc(it.name)}</b><small>${clock(g.at)}–${clock(g.at + g.long)}</small></div>` : ''; }).join('');
  const line = isToday && m > r.from && m < r.to ? `<i class="nowbar" style="top:${top(m, r)}"></i>` : '';
  return `<div class="rail" id="rail" data-from="${r.from}" style="height:${((r.to - r.from) * PX + 2).toFixed(0)}px"><div class="hours" aria-hidden="true">${hours}</div><div class="track" data-act="spot">${sleep(d.slept.from, d.wake)}${sleep(d.bed, DAY * 3)}${d.nap ? `<div class="sleep nap" style="top:${top(d.nap.from, r)};height:${((d.nap.to - d.nap.from) * PX).toFixed(1)}px"><span>Pui de somn</span></div>` : ''}${shift}${free}${slabs}${shades}${line}</div></div>`;
}

export function planHtml(): string {
  const k = ui.day, now = today(), m = minute(), d = shapeOf(k, state), loose = slots(k, state).filter((x) => x.at === null), wait = waiting(state), room = freeMinutes(k, state, k === now ? m : 0);
  const year = dateOf(k).getFullYear() === dateOf(now).getFullYear() ? '' : ` ${dateOf(k).getFullYear()}`, open = loose.filter((x) => !x.done), hit = k >= now ? clashes(k, state)[0] : undefined;
  const status = [d.shift ? `${d.shift.name}, ${clock(d.shift.from)}–${clock(d.shift.to)}` : state.shiftWork ? (reaches(k, state) ? 'Zi liberă' : 'Nicio tură pusă') : '', k >= now && room >= 15 ? `${d.shift || state.shiftWork ? 'ai' : 'Ai'} ${span(room)} libere` : ''].filter(Boolean).map((x) => `<span>${esc(x)}</span>`).join(', ');
  return `${head(`${upper(monthName(k))}${year}`, '', `<button class="round" data-act="plan-week" data-by="-1" aria-label="Săptămâna dinainte">${ICON.left}</button><button class="round" data-act="plan-week" data-by="1" aria-label="Săptămâna următoare">${ICON.right}</button><button class="round" data-act="month" aria-label="Luna și turele">${ICON.calendar}</button>`)}
<section class="panel" data-key="week">${strip()}</section>
<section class="panel day-panel" data-key="day"><header class="dayname"><div><h2>${upper(near(k, now) === longDate(k) ? longDate(k) : between(now, k) >= -1 && between(now, k) <= 2 ? near(k, now) : longDate(k))}</h2>${status ? `<p>${status}</p>` : ''}</div>${k === now ? '' : `<button class="pill" data-act="day" data-day="${now}">Azi</button>`}</header>
${hit ? `<section class="note warn" data-key="clash"><p>„${esc(hit.slot.item.name)}” ${hit.why === 'shift' ? 'cade în tură' : 'cade în somn'}.${hit.at === null ? ' În ziua asta nu mai încape.' : ''}</p><div class="acts">${hit.at === null ? '' : `<button class="pill full" data-act="follow" data-id="clash:${hit.slot.key}" data-code="place:${hit.slot.item.id}:${k}:${hit.at}">Îl mut la ${clock(hit.at)}</button>`}<button class="quiet" data-act="item" data-id="${hit.slot.item.id}" data-day="${k}">Îl deschid</button></div></section>` : ''}
${loose.length ? `<div class="loose" data-key="loose"><h3>Fără oră</h3><ul class="rows">${loose.map((x) => slotRow(x)).join('')}</ul></div>` : ''}
${ui.ghosts.length ? `<div class="offer" data-key="offer"><p>Așa ar încăpea. Le pun?</p><div class="acts"><button class="pill full" data-act="accept">Le pun așa</button><button class="quiet" data-act="refuse">Nu</button></div></div>` : open.length && k >= now ? `<button class="wide soft" data-key="arrange" data-act="arrange">Așază-mi ziua</button>` : ''}
${rail(k)}</section>
${wait.length ? `<section class="panel" data-key="waiting"><header class="ph"><h2>În așteptare</h2><p>${wait.length}</p></header><ul class="rows">${wait.map((i) => `<li class="row" data-key="i:${i.id}@wait"><button class="line" data-act="item" data-id="${i.id}"><span><b>${esc(i.name)}</b><small>${span(i.long)}${i.resume ? `, ai rămas la: ${esc(i.resume)}` : ''}</small></span></button><button class="pill" data-act="bring" data-id="${i.id}">${k === now ? 'Pune azi' : k === add(now, 1) ? 'Pune mâine' : `Pune ${DAY_LETTERS[weekday(k)]}`}</button></li>`).join('')}</ul></section>` : ''}`;
}

/** The strip slides out on one side and comes in from the other. */
function turnWeek(by: number): void {
  const old = document.getElementById('strip');
  ui.day = add(ui.day, by * 7); ui.ghosts = [];
  render();
  if (old && !still()) old.animate([{ transform: `translateX(${by * 44}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 340, easing: EASE });
}

export const planActs: Record<string, (d: DOMStringMap, node: HTMLElement, ev: MouseEvent) => void> = {
  'plan-week'(d) { haptic(); turnWeek(Number(d['by']) < 0 ? -1 : 1); },
  day(d) { const k = d['day']; if (k) { ui.day = k; ui.ghosts = []; haptic(); render(); } },
  arrange() {
    const k = ui.day, found = arrange(k, state, k === today() ? minute() : null);
    ui.ghosts = found; render();
    if (!found.length) { toast('Nu mai e loc în ziua asta.'); return; }
    haptic(true);
    document.querySelector('.slab.ghost')?.scrollIntoView({ block: 'center', behavior: still() ? 'auto' : 'smooth' });
  },
  accept() { const list = ui.ghosts, k = ui.day; ui.ghosts = []; haptic(true); act(() => { for (const g of list) { const i = state.items.find((x) => x.id === g.id); if (!i) continue; const thought = i.guess ?? i.long; place(i, k, g.at, g.long); if (!i.repeat && thought !== g.long) i.guess = thought; } }, 'Ziua e așezată'); },
  refuse() { ui.ghosts = []; render(); },
  bring(d) { const i = state.items.find((x) => x.id === d['id']), k = ui.day; if (i) { haptic(); act(() => { i.day = k; }, `${i.name}: ${near(k, today())}`); } },
  /** A tap on the empty track: something new, at that hour. */
  spot(_, node, ev) {
    if (ev.target instanceof Element && ev.target.closest('.slab, .sleep')) return;
    const from = Number(document.getElementById('rail')?.dataset['from'] ?? 0), at = from + (ev.clientY - node.getBoundingClientRect().top) / PX;
    addSheet({ day: ui.day, at: clamp(Math.floor(at / 15) * 15, 0, DAY - 15) });
  },
  item(d) { itemSheet(d['id'] ?? '', d['day'] ?? null); },
};

// ---- dragging: a finger held still lifts the block, and only then does it stop belonging to the scroll
interface Held { id: string; node: HTMLElement; edge: boolean; at: number; long: number; y: number; /** Where the finger is now. */ now: number; scroll: number; to: { at: number; long: number } }
let held: Held | null = null, timer = 0, press: { x: number; y: number; node: HTMLElement; edge: boolean } | null = null, ended = 0;
const said = document.createElement('span');
said.className = 'said';

export const isDragging = () => held !== null;
function lift(): void {
  if (!press) return;
  const { node, edge, y } = press, at = Number(node.dataset['at']), long = Number(node.dataset['long']);
  held = { id: node.dataset['slab'] ?? '', node, edge, at, long, y, now: y, scroll: scrollY, to: { at, long } };
  node.classList.add('lifted'); node.append(said);
  haptic(true); drag(y); requestAnimationFrame(creep);
}
/** Near an edge of the screen the page comes along, for as long as the finger rests there. */
function creep(): void {
  if (!held) return;
  const y = held.now, by = Math.abs(y - held.y) < 12 ? 0 : y > innerHeight - 130 ? 5 : y < 130 ? -5 : 0;
  if (by) { scrollBy(0, by); drag(y); }
  requestAnimationFrame(creep);
}
function drag(y: number): void {
  if (!held) return;
  held.now = y;
  const moved = (y - held.y + scrollY - held.scroll) / PX, step = 5, { node } = held;
  if (held.edge) held.to = { at: held.at, long: clamp(Math.round((held.long + moved) / step) * step, 10, DAY - 5) };
  else held.to = { at: clamp(Math.round((held.at + moved) / step) * step, 0, DAY - 5), long: held.long };
  node.style.transform = held.edge ? '' : `translateY(${((held.to.at - held.at) * PX).toFixed(1)}px)`;
  if (held.edge) node.style.height = `${Math.max(27, held.to.long * PX - 3)}px`;
  const text = held.edge ? `${span(held.to.long)}, până la ${clock(held.to.at + held.to.long)}` : `${clock(held.to.at)}–${clock(held.to.at + held.to.long)}`;
  if (said.textContent !== text) { said.textContent = text; if ((held.edge ? held.to.long : held.to.at) % 15 === 0) haptic(); }
}
function drop(): void {
  window.clearTimeout(timer); press = null;
  if (!held) return;
  const { id, node, to, at, long } = held, i = state.items.find((x) => x.id === id), k = ui.day;
  held = null; ended = Date.now(); said.remove(); node.classList.remove('lifted'); node.style.transform = '';
  if (i && (to.at !== at || to.long !== long)) act(() => place(i, k, to.at, to.long), `${i.name}: ${clock(to.at)}–${clock(to.at + to.long)}`); else render();
}
export function bindRail(app: HTMLElement): void {
  const start = (target: EventTarget | null, x: number, y: number, wait: number) => {
    const node = target instanceof Element ? target.closest<HTMLElement>('[data-slab]') : null;
    if (!node || (target instanceof Element && target.closest('.tick'))) return;
    press = { x, y, node, edge: target instanceof Element && !!target.closest('[data-edge]') };
    timer = window.setTimeout(lift, wait);
  };
  const moved = (x: number, y: number) => { if (press && !held && Math.hypot(x - press.x, y - press.y) > 9) { window.clearTimeout(timer); press = null; } };
  app.addEventListener('touchstart', (ev) => { const t = ev.touches[0]; if (t && ev.touches.length === 1) start(ev.target, t.clientX, t.clientY, 260); else drop(); }, { passive: true });
  app.addEventListener('touchmove', (ev) => { const t = ev.touches[0]; if (!t) return; if (held) { ev.preventDefault(); drag(t.clientY); } else moved(t.clientX, t.clientY); }, { passive: false });
  app.addEventListener('touchend', drop); app.addEventListener('touchcancel', drop);
  app.addEventListener('mousedown', (ev) => { if (ev.button === 0) start(ev.target, ev.clientX, ev.clientY, 120); });
  addEventListener('mousemove', (ev) => { if (held) drag(ev.clientY); });
  addEventListener('mouseup', () => { if (press || held) drop(); });
  // the click that ends a drag opens nothing
  app.addEventListener('click', (ev) => { if (Date.now() - ended < 350) { ev.stopPropagation(); ev.preventDefault(); } }, true);
  app.addEventListener('contextmenu', (ev) => { if (ev.target instanceof Element && ev.target.closest('[data-slab]')) ev.preventDefault(); });
  // a sideways pull turns the week
  let from: { x: number; y: number } | null = null;
  app.addEventListener('pointerdown', (ev) => { from = ev.target instanceof Element && ev.target.closest('#strip') ? { x: ev.clientX, y: ev.clientY } : null; });
  const release = (ev: PointerEvent) => { if (!from) return; const dx = ev.clientX - from.x, dy = ev.clientY - from.y; from = null; if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.5) { ended = Date.now(); turnWeek(dx < 0 ? 1 : -1); } };
  app.addEventListener('pointerup', release); app.addEventListener('pointercancel', release);
}
/** On today, the unrolled ring opens where the day has got to. */
export function scrollToNow(): void { const bar = document.querySelector('.nowbar'); if (bar) scrollTo({ top: Math.max(0, bar.getBoundingClientRect().top + scrollY - innerHeight * 0.45) }); }
