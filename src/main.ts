import './styles.css';
import './screens.css';
import { LACQUERS } from './dial/themes.ts';
import { stage, type Place, type Stage } from './dial/stage.ts';
import { follow, wakeAt } from './logic/acts.ts';
import { report } from './logic/coach.ts';
import { faceOf } from './logic/face.ts';
import { dayScore } from './logic/habits.ts';
import { arrange } from './logic/plan.ts';
import { add, clamp, clock, isKey, monday } from './logic/time.ts';
import { act, go, minute, render, setPainter, state, today, ui } from './ui/core.ts';
import { EASE, el, esc, fold, glide, haptic, patch, still } from './ui/dom.ts';
import { beat, bindRing, breathNow, digits, focusActs, focusForms, focusHtml, hourNow, isRunning, leftNow } from './ui/focus.ts';
import { habitActs, habitChanges, habitInputs } from './ui/habitsheet.ts';
import { habitsHtml } from './ui/habits.ts';
import { bindHand } from './ui/hand.ts';
import { bindPaint, importShifts, monthActs, monthSheet } from './ui/month.ts';
import { nightActs, nightInputs } from './ui/night.ts';
import { ICON } from './ui/parts.ts';
import { bindRail, isDragging, planActs, planHtml, scrollToNow } from './ui/plan.ts';
import { reviewHtml } from './ui/review.ts';
import { importBackup, settingActs, settingChanges, settingsHtml } from './ui/settings.ts';
import { closeSheet, isOpen, paintSheet } from './ui/sheet.ts';
import { isStart, startActs, startFace, startHtml, startPlace } from './ui/start.ts';
import { addSheet, behindSheet, itemSheet, thingActs, thingChanges, thingForms, thingInputs } from './ui/things.ts';
import { readingHtml, todayActs, todayHtml } from './ui/today.ts';

const app = el('app'), nav = el('nav'), toastBox = el('toast'), sheet = el('sheet'), canvas = el('dial'), root = document.documentElement;
let dial: Stage | null = null;

// ---- the colours of the page are those of the lacquer
let worn = '';
function dress(calm = false): void {
  if (worn === state.dial) return;
  worn = state.dial;
  const l = LACQUERS[state.dial];
  for (const name of ['page', 'deep', 'mid', 'hi', 'ink', 'metal', 'hand', 'accent', 'night'] as const) root.style.setProperty(`--${name}`, l[name]);
  l.areas.forEach((c, i) => root.style.setProperty(`--a${i}`, c));
  root.classList.toggle('pale', l.pale);
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', l.page);
  dial?.lacquer(l, calm);
}
const probe = document.body.appendChild(document.createElement('i'));
probe.style.cssText = 'position:fixed;visibility:hidden;padding-top:var(--t)';
const safeTop = () => parseFloat(getComputedStyle(probe).paddingTop) || 0;

// ---- pages, and the place of each one on the dial
interface Page { place: Place; tab: number; html: () => string }
const PAGES: Record<string, Page> = {
  azi: { place: 'today', tab: 0, html: () => todayHtml(safeTop(), dial !== null) },
  plan: { place: 'plan', tab: 1, html: () => planHtml(safeTop()) },
  obiceiuri: { place: 'habits', tab: 3, html: () => habitsHtml(safeTop()) },
  focus: { place: 'focus', tab: 4, html: () => focusHtml(safeTop()) },
  bilant: { place: 'review', tab: 3, html: () => reviewHtml(safeTop()) },
  setari: { place: 'plan', tab: 0, html: () => settingsHtml(safeTop(), __BUILD__) },
};
const START: Page = { place: 'today', tab: 0, html: () => startHtml(safeTop()) };
const DEPTH: Record<Place, number> = { today: 0, plan: 0, habits: 1, focus: 1, review: 1 };
const route = (): string => { const name = location.hash.slice(2).split('/')[0] ?? ''; return isStart() ? 'start' : name in PAGES ? name : 'azi'; };

let shown = '', standing: Place = 'today', peek: number | null = null;
const face = () => {
  const f = faceOf(today(), minute(), state, peek);
  // in the review the small hand shows the week on the page, not the last seven days
  dial?.face(shown === 'start' ? startFace(f) : shown === 'bilant' ? { ...f, reserve: report(ui.review, today(), state).share } : f);
};

function paint(): void {
  const name = route(), page = PAGES[name] ?? START, place = name === 'start' ? startPlace() : page.place, main = app.querySelector<HTMLElement>('main:not(.leave)'), first = !shown, was = standing;
  if (isDragging()) return;
  dress();
  const same = shown === name;
  shown = name;
  face();
  if (place !== standing || first) { standing = place; dial?.go(place, first); }
  if (main && same) glide(main, () => patch(main, page.html()));
  else {
    const next = document.createElement('main');
    next.className = first ? '' : `arrive ${place === 'plan' ? 'up' : was === 'plan' ? 'down' : DEPTH[place] >= DEPTH[was] ? 'in' : 'out'}`;
    next.tabIndex = -1; next.innerHTML = page.html();
    if (main) { main.className = 'leave'; main.style.top = `${-scrollY}px`; window.setTimeout(() => main.remove(), still() ? 0 : 180); }
    app.append(next); scrollTo(0, 0);
    document.body.dataset['page'] = name;
    if (!first) next.focus({ preventScroll: true });
  }
  if (name === 'focus') dial?.hour(hourNow());
  bar();
  if (isOpen()) paintSheet();
}

// ---- the bar with the crown
function bar(): void {
  if (!nav.childElementCount) nav.innerHTML = `<a href="#/azi">Azi</a><a href="#/plan">Plan</a><button class="crown" data-act="add" aria-label="Adaugă">${ICON.plus}</button><a href="#/obiceiuri">Obiceiuri</a><a href="#/focus">Focus</a><i class="pin" aria-hidden="true">${ICON.top}</i>`;
  const tab = PAGES[shown]?.tab ?? 0, on = nav.children[tab], last = nav.children[4];
  [...nav.children].forEach((x, i) => { x.classList.toggle('on', i === tab); if (i === tab && x instanceof HTMLAnchorElement) x.setAttribute('aria-current', 'page'); else x.removeAttribute('aria-current'); });
  if (on instanceof HTMLElement) nav.style.setProperty('--at', String(on.offsetLeft + on.offsetWidth / 2 - 5.5));
  if (last) { last.textContent = isRunning() ? `${leftNow()} min` : 'Focus'; last.classList.toggle('live', isRunning()); last.setAttribute('aria-label', isRunning() ? `Cronograful merge, mai sunt ${leftNow()} minute` : 'Focus'); }
  const away = shown === 'start' || (shown === 'focus' && isRunning());
  nav.classList.toggle('hidden', away); nav.inert = away || isOpen();
}

// ---- the line that tells what was done, and takes it back
let toastTimer = 0;
function toast(text: string, undo: (() => void) | null): void {
  const quiet = () => toastBox.classList.remove('on');
  if (!text) { quiet(); return; }
  toastBox.innerHTML = `<span>${esc(text)}</span>${undo ? '<button>Înapoi</button>' : ''}`;
  toastBox.querySelector('button')?.addEventListener('click', () => { haptic(); undo?.(); quiet(); });
  toastBox.classList.add('on'); window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(quiet, undo ? 5200 : 3400);
}

// ---- what a tap does
type Act = (d: DOMStringMap, node: HTMLElement, ev: MouseEvent) => void;
/** What was done, in words, for advice that was followed. */
function followed(code: string): string {
  const [what, id = '', a, b] = code.split(':'), habit = state.habits.find((h) => h.id === id)?.name ?? '', thing = state.items.find((i) => i.id === id)?.name ?? '';
  if (what === 'goal') return `${habit}: ținta e acum ${Number(a).toLocaleString('ro-RO')}`;
  if (what === 'hour') return `${habit}: la ${clock(Number(a))}`;
  if (what === 'small') return `${habit}: varianta scurtă`;
  if (what === 'pause') return `${habit}: pe pauză`;
  if (what === 'place') return `${thing}: mutat la ${clock(Number(b))}`;
  if (what === 'easy') return 'În turele acelea ajunge varianta scurtă';
  if (what === 'rota') return 'Turele merg mai departe';
  return 'Obiceiul începe azi';
}
/** A new week comes in from the side it lies on. */
function turnPage(by: number, selector: string): void {
  render();
  if (still()) return;
  for (const x of app.querySelectorAll<HTMLElement>(selector)) x.animate([{ transform: `translateX(${Math.sign(by) * 42}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 340, easing: EASE });
}
const ACTS: Record<string, Act> = {
  ...todayActs, ...habitActs, ...thingActs, ...planActs, ...monthActs, ...nightActs, ...focusActs, ...settingActs, ...startActs,
  close() { closeSheet(); bar(); },
  add() { addSheet(shown === 'plan' ? { day: ui.day } : shown === 'azi' ? { day: today() } : {}); },
  week(d) { const by = Number(d['by']), to = add(ui.week, by); if (to <= monday(today())) { ui.week = to; haptic(); turnPage(by, '.strings, .letters'); } },
  'review-by'(d) { const by = Number(d['by']), to = add(ui.review, by); if (to <= monday(today())) { ui.review = to; haptic(); turnPage(by, '.days, .part'); } },
  review(d) { const week = d['week']; if (!isKey(week)) return; ui.review = week; state.said[`review:${week}`] = today(); act(() => {}); go('bilant'); },
  follow(d) {
    const code = d['code'] ?? '', [what, id = '', day] = code.split(':');
    if (what === 'behind') { behindSheet(); return; }
    if (what === 'item') { itemSheet(id, isKey(day) ? day : null); return; }
    if (what === 'month') { monthSheet(today()); return; }
    if (what === 'copy') { settingActs['export']?.({}); return; }
    haptic(true);
    act(() => { if (follow(code, today(), state, minute()) && d['id']) state.said[d['id']] = today(); }, () => followed(code));
  },
  /** What was left behind comes to today, and the plan shows where it would fit. */
  'all-today'(d, node, ev) {
    thingActs['all-today']?.(d);
    if (!arrange(today(), state, minute()).length) return;
    ui.day = today(); go('plan'); planActs['arrange']?.(d, node, ev);
  },
  film() { closeSheet(); go('azi'); window.setTimeout(playFilm, 60); },
};

// ---- the opening film: once a day, and the page comes in when the dial has landed on it
const FILM = 'cadran:film', date = () => new Date().toDateString();
function filmIsDue(): boolean {
  if (!dial || still() || state.opening === 'off' || isRunning() || (shown !== 'azi' && shown !== 'start')) return false;
  if (state.opening === 'always') return true;
  try { return localStorage.getItem(FILM) !== date(); } catch { return false; }
}
function playFilm(): void {
  if (!dial || still()) return;
  try { localStorage.setItem(FILM, date()); } catch { /* no room: it only plays once more */ }
  root.classList.remove('landed'); root.classList.add('film'); scrollTo(0, 0);
  dial.film(() => {
    root.classList.remove('film'); root.classList.add('landed');
    window.setTimeout(() => root.classList.remove('landed'), 1700);
    dial?.sweep(1900);
  });
}
for (const name of ['pointerdown', 'keydown'] as const) document.addEventListener(name, () => { if (root.classList.contains('film')) dial?.skip(); });

const whole = () => { const { done, due } = dayScore(today(), state); return due > 0 && done === due; };
document.addEventListener('click', (ev) => {
  const t = ev.target;
  if (!(t instanceof Element)) return;
  const head = t.closest('summary');
  if (head?.parentElement instanceof HTMLDetailsElement) { ev.preventDefault(); fold(head.parentElement); return; }
  const node = t.closest<HTMLElement>('[data-act]');
  if (!node) {
    // the tab of the page already open leads to its beginning, or in the plan to this very hour
    const link = t.closest('a[href^="#/"]');
    if (link && link.getAttribute('href') === `#/${shown}`) { ev.preventDefault(); if (shown === 'plan' && ui.day !== today()) { ui.day = today(); render(); } else if (shown === 'plan' && scrollY < 40) scrollToNow(); else scrollTo({ top: 0, behavior: still() ? 'auto' : 'smooth' }); }
    return;
  }
  const name = node.dataset['act'] ?? '', before = whole(), fresh = isStart();
  ACTS[name]?.(node.dataset, node, ev);
  if ((!before && whole()) || name === 'close-day') { dial?.gleam(); haptic(true); }
  // the first day opens with the hand running over it and laying everything in its place
  if (fresh && !isStart()) { dial?.sweep(1900); keepData(); }
});

// ---- what is typed, picked and brought from a file
const CHANGES: Record<string, (d: DOMStringMap, value: string) => void> = {
  ...habitChanges, ...thingChanges, ...settingChanges,
  woke(_, v) { const [a, b] = v.split(':').map(Number); if (a === undefined || b === undefined || !Number.isFinite(a + b)) return; act(() => wakeAt(today(), clamp(a * 60 + b, 0, 1439), state), `Trezire la ${v}`); },
};
const INPUTS: Record<string, (value: string) => void> = { ...habitInputs, ...thingInputs, ...nightInputs };
const FORMS: Record<string, (form: HTMLFormElement) => void> = { ...thingForms, ...focusForms };
const FILES: Record<string, (file: File) => Promise<void>> = { shifts: importShifts, backup: importBackup };
/** The wheels of an iPhone report every turn: the hour counts once they are put away, or a card would vanish under them. */
const wheels = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.userAgent.includes('Mac') && navigator.maxTouchPoints > 1);
let turned: HTMLInputElement | null = null;
const changed = (x: HTMLInputElement | HTMLSelectElement) => CHANGES[x.dataset['change'] ?? '']?.(x.dataset, x.value);
document.addEventListener('change', (ev) => {
  const x = ev.target;
  if (x instanceof HTMLInputElement && x.dataset['file']) { const file = x.files?.[0]; if (file) void FILES[x.dataset['file']]?.(file).finally(() => { x.value = ''; }); return; }
  if (!(x instanceof HTMLInputElement || x instanceof HTMLSelectElement) || !x.dataset['change']) return;
  if (wheels && x instanceof HTMLInputElement && (x.type === 'time' || x.type === 'date')) turned = x; else changed(x);
});
document.addEventListener('focusout', (ev) => { const x = turned; if (x && ev.target === x) { turned = null; changed(x); } });
document.addEventListener('input', (ev) => { const x = ev.target; if (x instanceof HTMLInputElement || x instanceof HTMLTextAreaElement) INPUTS[x.dataset['input'] ?? '']?.(x.value); });
document.addEventListener('submit', (ev) => { ev.preventDefault(); const form = ev.target; if (form instanceof HTMLFormElement) FORMS[form.dataset['form'] ?? '']?.(form); });
document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape' && isOpen()) { closeSheet(); bar(); }
  if (ev.key === 'Enter' && ev.target instanceof HTMLInputElement && !ev.target.form) ev.target.blur();
});

// ---- the finger on the instruments
bindHand(app, (m) => { peek = m; face(); const r = document.getElementById('reading'); if (r) patch(r, readingHtml(m ?? minute(), m === null)); });
bindRail(app);
bindRing(app, () => { dial?.hour(hourNow()); tell(); });
bindPaint(sheet); bindPaint(app);

// ---- the time that goes by
let day = today(), seen = minute();
function pulse(): void {
  const k = today(), m = minute();
  if (k !== day) { if (ui.day <= day) ui.day = k; ui.week = ui.review = monday(k); day = k; render(); return; }
  if (m === seen) return;
  seen = m;
  if (shown === 'azi' || shown === 'plan') render(); else { face(); bar(); }
}
window.setInterval(pulse, 5000);
/** The digits of the chronograph, changed only when they read differently. */
function tell(): void {
  const box = document.getElementById('digits'), text = digits();
  if (box && box.dataset['is'] !== text) { patch(box, text); box.dataset['is'] = text; }
}
/** True when the chronograph has just come to its end; on another page it is said in words. */
function rang(): boolean {
  if (!beat()) return false;
  dial?.gleam();
  if (shown !== 'focus') toast('Timpul s-a terminat.', null);
  return true;
}
window.setInterval(() => {
  if (!isRunning() || rang()) return;
  if (shown === 'focus') { dial?.hour(hourNow()); tell(); }
  const b = shown === 'focus' ? breathNow() : null, lung = document.getElementById('lung');
  if (b && lung) { lung.style.transform = `scale(${(0.62 + b.size * 0.38).toFixed(3)})`; const word = lung.previousElementSibling; if (word && word.textContent !== b.word) { word.textContent = b.word; haptic(); } }
}, 200);

addEventListener('hashchange', () => { haptic(); if (isOpen()) closeSheet(); render(); });
addEventListener('scroll', () => document.body.classList.toggle('scrolled', scrollY > 24), { passive: true });
addEventListener('resize', () => { dial?.resize(); render(); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible' || rang()) return; pulse(); render(); });
// The first painting of a page waits for the graphics card to learn its shadows and gradients: half a second for the
// pearls of the habits. Each page is painted once, unseen, while nothing happens, so that the visit itself does not wait.
const later = (go: () => void) => { if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(go, { timeout: 1500 }); else window.setTimeout(go, 300); };
function rehearse(): void {
  const names = Object.keys(PAGES).filter((name) => name !== shown), box = document.createElement('div');
  box.className = 'rehearsal'; box.inert = true; box.setAttribute('aria-hidden', 'true');
  let down = 0;
  const next = () => {
    if (root.classList.contains('film') || isOpen() || isDragging()) { window.setTimeout(() => later(next), 600); return; }
    const sheet = box.firstElementChild;
    // a long page is painted one screen at a time, all the way down
    if (sheet instanceof HTMLElement && (down += innerHeight) < Math.min(sheet.offsetHeight, innerHeight * 6)) sheet.style.transform = `translateY(${-down}px)`;
    else {
      const name = names.shift(), page = name === undefined ? undefined : PAGES[name];
      if (!page) { box.remove(); return; }
      box.innerHTML = `<main>${page.html()}</main>`; down = 0;
      if (!box.isConnected) document.body.append(box);
    }
    requestAnimationFrame(() => requestAnimationFrame(() => later(next)));
  };
  window.setTimeout(() => later(next), 900);
}

/** The marks live only here: the browser is asked not to clear them when space runs low. */
function keepData(): void { if ('storage' in navigator) void navigator.storage.persist().catch(() => false); }

setPainter(paint, toast, () => toast('Nu mai e loc pe telefon. Fă o copie din Setări.', null));
// the numerals of the dial are printed once, so their letters are waited for; but on a bad line they may never come
let waited = false;
const letters = Promise.allSettled(['340', '430'].map((w) => document.fonts.load(`${w} 60px Spartan`, '0123456789'))).then(() => { if (waited) dial?.reprint(); });
await Promise.race([letters, new Promise((go) => { window.setTimeout(go, 2500); })]);
waited = true;
if (canvas instanceof HTMLCanvasElement) dial = stage(canvas, LACQUERS[state.dial], safeTop);
root.classList.toggle('flat', !dial);
if (import.meta.env.DEV) Object.assign(window, { dial });
dress(true);
if (isRunning() && !location.hash) location.replace('#/focus');
face(); dial?.resize();
render();
if (filmIsDue()) playFilm();
if (state.born) keepData();
if (!isStart()) rehearse();

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  const worker = navigator.serviceWorker, had = worker.controller !== null;
  worker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => { /* private window: only the use without a connection is lost */ });
  // An app on the home screen is resumed from memory, not launched again, so it would never look for a new version. It
  // asks each time it comes back to the screen, and takes the new one when nothing is in progress.
  const busy = () => isRunning() || isOpen() || isStart() || ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName ?? '');
  let waiting = false;
  const renew = () => { waiting = busy(); if (!waiting) location.reload(); };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    if (waiting) renew(); else void worker.getRegistration().then((r) => r?.update()).catch(() => { /* no connection: next time */ });
  });
  // a launch takes the page from the network, so after a deploy it is already the new one: nothing to reload
  const isNewest = async (): Promise<boolean> => {
    const age = (name: string) => Number(name.split('-')[1]), [newest] = (await caches.keys()).filter((k) => k.startsWith('cadran-')).sort((a, b) => age(b) - age(a));
    return newest !== undefined && (await (await caches.open(newest)).match(import.meta.url)) !== undefined;
  };
  worker.addEventListener('controllerchange', () => { if (had) void isNewest().catch(() => false).then((same) => { if (!same) renew(); }); });
}
