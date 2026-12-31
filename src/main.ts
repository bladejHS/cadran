import './styles.css';
import './screens.css';
import { follow, wakeAt } from './logic/acts.ts';
import { arrange } from './logic/plan.ts';
import { LACQUERS } from './logic/themes.ts';
import { add, clamp, clock, isKey, monday } from './logic/time.ts';
import { act, go, minute, onSaved, render, setPainter, state, today, ui } from './ui/core.ts';
import { refresh as refreshCalendar, soon as calendarSoon } from './ui/calsync.ts';
import { EASE, el, esc, fold, glide, haptic, patch, still } from './ui/dom.ts';
import { beat, breathNow, digits, focusActs, focusForms, focusHtml, isRunning, leftNow, shareNow } from './ui/focus.ts';
import { goalActs, goalChanges, goalForms, goalInputs, goalsHtml } from './ui/goals.ts';
import { guidesHtml } from './ui/guides.ts';
import { habitActs, habitChanges, habitInputs } from './ui/habitsheet.ts';
import { habitsHtml } from './ui/habits.ts';
import { homeHtml } from './ui/home.ts';
import { journalActs, journalChanges, journalHtml, journalInputs } from './ui/journal.ts';
import { bindPaint, importShifts, monthActs, monthSheet } from './ui/month.ts';
import { nightActs, nightInputs } from './ui/night.ts';
import { noteActs, noteChanges, noteForms, noteInputs, notesHtml } from './ui/notes.ts';
import { ICON, LOGO } from './ui/parts.ts';
import { hang, photoActs, photoFiles } from './ui/photos.ts';
import { bindRail, isDragging, planActs, planHtml, scrollToNow } from './ui/plan.ts';
import { reviewHtml } from './ui/review.ts';
import { importBackup, settingActs, settingChanges, settingsHtml } from './ui/settings.ts';
import { closeSheet, isOpen, paintSheet } from './ui/sheet.ts';
import { isStart, startActs, startHtml } from './ui/start.ts';
import { taskActs, tasksHtml } from './ui/tasks.ts';
import { addSheet, behindSheet, itemSheet, thingActs, thingChanges, thingForms, thingInputs } from './ui/things.ts';
import { readingHtml, todayActs } from './ui/today.ts';
import { toolActs, toolInputs, toolsHtml } from './ui/tools.ts';

const app = el('app'), nav = el('nav'), side = el('side'), running = el('running'), toastBox = el('toast'), sheet = el('sheet'), root = document.documentElement;

// ---- the colours of the page are those of the theme
let worn = '';
function dress(): void {
  if (worn === state.theme) return;
  worn = state.theme;
  const l = LACQUERS[state.theme];
  for (const name of ['page', 'deep', 'mid', 'hi', 'ink', 'metal', 'hand', 'accent', 'night'] as const) root.style.setProperty(`--${name}`, l[name]);
  l.areas.forEach((c, i) => root.style.setProperty(`--a${i}`, c));
  root.classList.toggle('pale', l.pale);
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', l.page);
}

// ---- the pages, gathered in four places: the bar on the phone holds the places, a row of tabs the pages of each one
interface Page { title: string; icon: string; html: () => string }
const PAGES: Record<string, Page> = {
  acasa: { title: 'Azi', icon: ICON.home, html: homeHtml },
  plan: { title: 'Plan', icon: ICON.calendar, html: planHtml },
  sarcini: { title: 'Sarcini', icon: ICON.tasks, html: tasksHtml },
  obiceiuri: { title: 'Obiceiuri', icon: ICON.habits, html: habitsHtml },
  obiective: { title: 'Obiective', icon: ICON.goals, html: goalsHtml },
  ghiduri: { title: 'Ghiduri', icon: ICON.guides, html: guidesHtml },
  focus: { title: 'Cronometru', icon: ICON.focus, html: focusHtml },
  unelte: { title: 'Unelte', icon: ICON.tools, html: toolsHtml },
  jurnal: { title: 'Jurnal', icon: ICON.journal, html: journalHtml },
  notite: { title: 'Notițe', icon: ICON.notes, html: notesHtml },
  bilant: { title: 'Bilanț', icon: ICON.review, html: reviewHtml },
  setari: { title: 'Setări', icon: ICON.gear, html: () => settingsHtml(__BUILD__) },
};
interface Zone { title: string; icon: string; pages: string[] }
const ZONES: Zone[] = [
  { title: 'Azi', icon: ICON.home, pages: ['acasa', 'plan', 'sarcini'] },
  { title: 'Obiceiuri', icon: ICON.habits, pages: ['obiceiuri', 'obiective', 'ghiduri'] },
  { title: 'Focus', icon: ICON.focus, pages: ['focus', 'unelte'] },
  { title: 'Eu', icon: ICON.person, pages: ['jurnal', 'notite', 'bilant', 'setari'] },
];
const ORDER = ['start', ...ZONES.flatMap((z) => z.pages)];
const zoneOf = (name: string): number => ZONES.findIndex((z) => z.pages.includes(name));
/** The page last seen in each place: the bar leads back to it. */
const lastIn: string[] = ZONES.map((z) => z.pages[0] ?? 'acasa');
/** The old pages, from links kept on the phone, lead to the new ones. */
const OLD: Record<string, string> = { azi: 'acasa', meniu: 'jurnal' };
const route = (): string => { const name = location.hash.slice(2).split('/')[0] ?? '', to = OLD[name] ?? name; return isStart() ? 'start' : to in PAGES ? to : 'acasa'; };
/** The tabs of the place a page belongs to. */
function tabsOf(name: string): string {
  const zone = ZONES[zoneOf(name)];
  if (!zone || zone.pages.length < 2) return '';
  return `<nav class="tabs" data-key="tabs" aria-label="${zone.title}">${zone.pages.map((p) => `<a href="#/${p}"${p === name ? ' class="on" aria-current="page"' : ''}>${PAGES[p]?.title ?? ''}</a>`).join('')}</nav>`;
}

let shown = '';
function paint(): void {
  if (isDragging()) return;
  const name = route(), main = app.querySelector<HTMLElement>('main:not(.leave)'), first = !shown, was = shown;
  dress();
  shown = name;
  const html = name === 'start' ? startHtml() : `${tabsOf(name)}${PAGES[name]?.html() ?? ''}`;
  if (zoneOf(name) >= 0) lastIn[zoneOf(name)] = name;
  if (main && was === name) glide(main, () => patch(main, html));
  else {
    const next = document.createElement('main');
    next.className = first ? '' : `arrive ${ORDER.indexOf(name) >= ORDER.indexOf(was) ? 'in' : 'out'}`;
    next.tabIndex = -1; next.innerHTML = html;
    if (main) { main.className = 'leave'; main.style.top = `${-scrollY}px`; window.setTimeout(() => main.remove(), still() ? 0 : 180); }
    app.append(next); scrollTo(0, 0);
    document.body.dataset['page'] = name;
    const title = PAGES[name]?.title;
    document.title = name !== 'acasa' && title ? `${title}, Cadran` : 'Cadran';
    if (!first) next.focus({ preventScroll: true });
  }
  bars();
  if (isOpen()) paintSheet();
}

// ---- the bar with the four places on the phone, the side bar on a wide screen, and the chronograph that runs meanwhile
const zoneLink = (z: Zone, i: number) => `<a href="#/${z.pages[0] ?? 'acasa'}" data-zone="${i}">${z.icon}<span>${z.title}</span></a>`;
function bars(): void {
  if (!nav.childElementCount) nav.innerHTML = `${ZONES.slice(0, 2).map((z, i) => zoneLink(z, i)).join('')}<button class="crown" data-act="add" aria-label="Adaugă">${ICON.plus}</button>${ZONES.slice(2).map((z, i) => zoneLink(z, i + 2)).join('')}`;
  if (!side.childElementCount) side.innerHTML = `<div class="brand">${LOGO}<b>Cadran</b></div><button class="side-add" data-act="add">${ICON.plus}<span>Adaugă</span></button>${ZONES.map((z) => `<nav class="side-zone" aria-label="${z.title}"><h2>${z.title}</h2>${z.pages.map((n) => `<a href="#/${n}" data-page="${n}">${PAGES[n]?.icon ?? ''}<span>${PAGES[n]?.title ?? ''}</span></a>`).join('')}</nav>`).join('')}`;
  const here = zoneOf(shown), away = shown === 'start';
  for (const x of nav.querySelectorAll<HTMLAnchorElement>('[data-zone]')) {
    const i = Number(x.dataset['zone']), zone = ZONES[i];
    mark(x, i === here);
    // inside its own place the tab leads to the first page of it, from elsewhere back to the page last seen there
    if (zone) x.setAttribute('href', `#/${i === here ? zone.pages[0] : lastIn[i]}`);
  }
  for (const x of side.querySelectorAll<HTMLElement>('[data-page]')) mark(x, x.dataset['page'] === shown);
  nav.classList.toggle('hidden', away); nav.inert = away || isOpen();
  side.classList.toggle('hidden', away); side.inert = away || isOpen();
  const live = isRunning() && shown !== 'focus' && !away, text = live ? `${leftNow()} min` : '';
  running.classList.toggle('on', live); running.inert = !live || isOpen();
  if (running.dataset['is'] !== text) { running.dataset['is'] = text; running.innerHTML = `${ICON.focus}<span>${text}</span>`; running.setAttribute('aria-label', live ? `Cronograful merge, mai sunt ${leftNow()} minute` : 'Focus'); }
}
function mark(x: Element, on: boolean): void {
  x.classList.toggle('on', on);
  if (on && x instanceof HTMLAnchorElement) x.setAttribute('aria-current', 'page'); else x.removeAttribute('aria-current');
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
  ...goalActs, ...journalActs, ...noteActs, ...taskActs, ...toolActs, ...photoActs,
  close() { closeSheet(); bars(); },
  add() { addSheet(shown === 'plan' ? { day: ui.day } : shown === 'acasa' ? { day: today() } : {}); },
  week(d) { const by = Number(d['by']), to = add(ui.week, by); if (to <= monday(today())) { ui.week = to; haptic(); turnPage(by, '.strings, .letters'); } },
  'review-by'(d) { const by = Number(d['by']), to = add(ui.review, by); if (to <= monday(today())) { ui.review = to; haptic(); turnPage(by, '.days, .score, .part'); } },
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
};

document.addEventListener('click', (ev) => {
  const t = ev.target;
  if (!(t instanceof Element)) return;
  const head = t.closest('summary');
  if (head?.parentElement instanceof HTMLDetailsElement) { ev.preventDefault(); fold(head.parentElement); return; }
  const node = t.closest<HTMLElement>('[data-act]');
  if (!node) {
    // the link of the page already open leads to its beginning, or in the plan to this very hour
    const link = t.closest('a[href^="#/"]');
    if (link && link.getAttribute('href') === `#/${shown}`) { ev.preventDefault(); if (shown === 'plan' && ui.day !== today()) { ui.day = today(); render(); } else if (shown === 'plan' && scrollY < 40) scrollToNow(); else scrollTo({ top: 0, behavior: still() ? 'auto' : 'smooth' }); }
    return;
  }
  const name = node.dataset['act'] ?? '', fresh = isStart();
  ACTS[name]?.(node.dataset, node, ev);
  if (fresh && !isStart()) keepData();
});

// ---- what is typed, picked and brought from a file
const CHANGES: Record<string, (d: DOMStringMap, value: string) => void> = {
  ...habitChanges, ...thingChanges, ...settingChanges, ...goalChanges, ...journalChanges, ...noteChanges,
  woke(_, v) { const [a, b] = v.split(':').map(Number); if (a === undefined || b === undefined || !Number.isFinite(a + b)) return; act(() => wakeAt(today(), clamp(a * 60 + b, 0, 1439), state), `Trezire la ${v}`); },
};
const plainInputs: Record<string, (value: string) => void> = { ...habitInputs, ...thingInputs, ...nightInputs, ...goalInputs, ...noteInputs, ...toolInputs };
const INPUTS: Record<string, (value: string, d: DOMStringMap) => void> = { ...plainInputs, ...journalInputs };
const FORMS: Record<string, (form: HTMLFormElement) => void> = { ...thingForms, ...focusForms, ...goalForms, ...noteForms };
const FILES: Record<string, (file: File) => Promise<void>> = { shifts: importShifts, backup: importBackup, ...photoFiles };
/** The wheels of an iPhone report every turn: the hour counts once they are put away, or a card would vanish under them. */
const wheels = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.userAgent.includes('Mac') && navigator.maxTouchPoints > 1);
let turned: HTMLInputElement | null = null;
const changed = (x: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement) => CHANGES[x.dataset['change'] ?? '']?.(x.dataset, x.value);
document.addEventListener('change', (ev) => {
  const x = ev.target;
  if (x instanceof HTMLInputElement && x.dataset['file']) { const file = x.files?.[0]; if (file) void FILES[x.dataset['file']]?.(file).finally(() => { x.value = ''; }); return; }
  if (!(x instanceof HTMLInputElement || x instanceof HTMLSelectElement || x instanceof HTMLTextAreaElement) || !x.dataset['change']) return;
  if (wheels && x instanceof HTMLInputElement && (x.type === 'time' || x.type === 'date')) turned = x; else changed(x);
});
document.addEventListener('focusout', (ev) => { const x = turned; if (x && ev.target === x) { turned = null; changed(x); } });
document.addEventListener('input', (ev) => { const x = ev.target; if (x instanceof HTMLInputElement || x instanceof HTMLTextAreaElement) INPUTS[x.dataset['input'] ?? '']?.(x.value, x.dataset); });
document.addEventListener('submit', (ev) => { ev.preventDefault(); const form = ev.target; if (form instanceof HTMLFormElement) FORMS[form.dataset['form'] ?? '']?.(form); });
document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape' && isOpen()) { closeSheet(); bars(); }
  if (ev.key === 'Enter' && ev.target instanceof HTMLInputElement && !ev.target.form) ev.target.blur();
});

// ---- the finger on the plan and on the month
bindRail(app);
bindPaint(sheet); bindPaint(app);

// ---- the time that goes by
let day = today(), seen = minute();
function pulse(): void {
  const k = today(), m = minute();
  if (k !== day) { if (ui.day <= day) ui.day = k; ui.week = ui.review = monday(k); day = k; render(); return; }
  if (m === seen) return;
  seen = m;
  // what changes by the minute: the page with the day on it, and the reading of the moment
  if (shown === 'acasa' || shown === 'plan') render();
  else { const r = document.getElementById('reading'); if (r) patch(r, readingHtml(m)); bars(); }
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
  if (shown !== 'focus') toast('Timpul s-a terminat.', null);
  bars();
  return true;
}
window.setInterval(() => {
  if (!isRunning() || rang()) return;
  if (shown === 'focus') { tell(); app.querySelector<HTMLElement>('main:not(.leave) .timer')?.style.setProperty('--p', shareNow().toFixed(4)); }
  else if (running.dataset['is'] !== `${leftNow()} min`) bars();
  const b = shown === 'focus' ? breathNow() : null, lung = document.getElementById('lung');
  if (b && lung) { lung.style.transform = `scale(${(0.62 + b.size * 0.38).toFixed(3)})`; const word = lung.parentElement?.querySelector('.face span'); if (word && word.textContent !== b.word) { word.textContent = b.word; haptic(); } }
}, 200);

addEventListener('hashchange', () => { haptic(); if (isOpen()) closeSheet(); render(); });
addEventListener('scroll', () => document.body.classList.toggle('scrolled', scrollY > 24), { passive: true });
document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible' || rang()) return; pulse(); render(); });
// The first painting of a page waits for the graphics card to learn its shadows and gradients: half a second for the
// pearls of the habits. Each page is painted once, unseen, while nothing happens, so that the visit itself does not wait.
const later = (go: () => void) => { if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(go, { timeout: 1500 }); else window.setTimeout(go, 300); };
function rehearse(): void {
  const names = Object.keys(PAGES).filter((name) => name !== shown), box = document.createElement('div');
  box.className = 'rehearsal'; box.inert = true; box.setAttribute('aria-hidden', 'true');
  let down = 0;
  const next = () => {
    if (isOpen() || isDragging()) { window.setTimeout(() => later(next), 600); return; }
    const sheet = box.firstElementChild;
    // a long page is painted one screen at a time, all the way down
    if (sheet instanceof HTMLElement && (down += innerHeight) < Math.min(sheet.offsetHeight, innerHeight * 6)) sheet.style.transform = `translateY(${-down}px)`;
    else {
      const name = names.shift(), page = name === undefined ? undefined : PAGES[name];
      if (!page) { box.remove(); return; }
      // the ids belong to the page on show, and the pictures in the sky to the hero
      box.innerHTML = `<main>${page.html().replace(/ id="[^"]*"/g, '').replace(/url\(#[^)]*\)/g, 'none')}</main>`; down = 0;
      if (!box.isConnected) document.body.append(box);
    }
    requestAnimationFrame(() => requestAnimationFrame(() => later(next)));
  };
  window.setTimeout(() => later(next), 900);
}

/** The marks live only here: the browser is asked not to clear them when space runs low. */
function keepData(): void { if ('storage' in navigator) void navigator.storage.persist().catch(() => false); }

setPainter(paint, toast, () => toast('Nu mai e loc pe telefon. Fă o copie din Setări.', null));
onSaved(calendarSoon);
refreshCalendar();
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refreshCalendar(); });
hang();
dress();
if (isRunning() && !location.hash) location.replace('#/focus');
render();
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
