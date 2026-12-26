/* Focus: a chronograph for one thing at a time. The minutes are counted from the clock, not by the page, so they stay
   right even when the phone puts the app to sleep. */
import { addItem, setValue, toggleItem } from '../logic/acts.ts';
import { bestHours, isWork, minutesOn, record, weekMinutes } from '../logic/focus.ts';
import { asks, goalOn, kept, look, markOf } from '../logic/habits.ts';
import { drift, slots, topsOf } from '../logic/plan.ts';
import { dayAt, minuteIn } from '../logic/rhythm.ts';
import { areaOf, understand } from '../logic/say.ts';
import { clamp, clock, count, DAY_LETTERS, span, weekday } from '../logic/time.ts';
import { isArea, type Area, type Session } from '../logic/types.ts';
import { spotOf, type Hour } from '../dial/stage.ts';
import { act, go, render, save, state, today, toast } from './core.ts';
import { esc, haptic } from './dom.ts';
import { chip, ICON } from './parts.ts';

const KEY = 'cadran:focus';
type Work = 'work' | 'break' | 'breath';
interface Run { work: Work; start: number; asked: number; /** Milliseconds spent paused, and since when it is paused now. */ rested: number; since: number | null; item: string | null; habit: string | null; name: string; area: Area }
interface Finished { session: Session | null; run: Run; early: boolean }

type Bag = Record<string, unknown>;
const isBag = (v: unknown): v is Bag => typeof v === 'object' && v !== null;
const text = (v: unknown) => (typeof v === 'string' ? v : null), real = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
function kept0(): Run | null {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (!isBag(v) || !real(v['start']) || !real(v['asked']) || !real(v['rested'])) return null;
    return { work: v['work'] === 'break' ? 'break' : v['work'] === 'breath' ? 'breath' : 'work', start: v['start'], asked: clamp(v['asked'], 1, 180), rested: v['rested'], since: real(v['since']) ? v['since'] : null, item: text(v['item']), habit: text(v['habit']), name: text(v['name']) ?? '', area: isArea(v['area']) ? v['area'] : 0 };
  } catch { return null; }
}
let run: Run | null = kept0(), finished: Finished | null = null, asked = 25, chosen: { type: 'item' | 'habit' | 'none'; id: string } | null = null;
function keep(): void { try { if (run) localStorage.setItem(KEY, JSON.stringify(run)); else localStorage.removeItem(KEY); } catch { /* the clock still runs while the page is open */ } }

/** Forgets what runs, without writing it down. */
export function drop(): void { run = finished = null; keep(); void hold(false); }

export const isRunning = () => run !== null;
/** Whole minutes left, for the bar under the other pages. */
export const leftNow = () => (run ? Math.max(1, Math.ceil(run.asked - passed(run))) : 0);
/** Minutes gone by, without the pauses. */
const passed = (r: Run) => Math.max(0, ((r.since ?? Date.now()) - r.start - r.rested) / 6e4);
export const hourNow = (): Hour => (run ? { asked: run.asked, passed: Math.min(run.asked, passed(run)), area: run.area, running: run.since === null } : { asked, passed: 0, area: target().area, running: false });

// ---- what it is for
interface Target { type: 'item' | 'habit' | 'none'; id: string; name: string; area: Area; long: number; line: string; resume: string }
function targets(): Target[] {
  const k = today(), out: Target[] = [], seen = new Set<string>();
  for (const x of [...topsOf(k, state), ...slots(k, state)]) {
    if (x.done || seen.has(x.item.id)) continue;
    seen.add(x.item.id);
    out.push({ type: 'item', id: x.item.id, name: x.item.name, area: x.item.area, long: x.long, line: [x.at === null ? '' : clock(x.at), span(x.long)].filter(Boolean).join(', '), resume: x.item.resume });
  }
  for (const h of state.habits) if (h.kind === 'time' && h.seed !== 'pui' && asks(h, k, state) && !kept(look(h, k, state))) { const left = Math.max(1, goalOn(h, k) - (markOf(h, k, state)?.v ?? 0)); out.push({ type: 'habit', id: h.id, name: h.name, area: h.area, long: left, line: `mai sunt ${span(left)}`, resume: '' }); }
  return out;
}
const NOTHING: Target = { type: 'none', id: '', name: 'Concentrare', area: 0, long: 25, line: 'fără un lucru anume', resume: '' };
function target(): Target { const all = targets(); return chosen?.type === 'none' ? NOTHING : all.find((t) => t.type === chosen?.type && t.id === chosen.id) ?? all[0] ?? NOTHING; }
export function aim(type: 'item' | 'habit', id: string, long: number): void { chosen = { type, id }; asked = clamp(Math.round(long), 1, 120); }

// ---- the sound and the light
let sound: AudioContext | null = null;
/** iOS lets a page make a sound only if it was woken by a tap. */
function wake(): void { try { sound ??= new AudioContext(); void sound.resume(); } catch { sound = null; } }
function chime(): void {
  if (!sound || sound.state !== 'running') return;
  const at = sound.currentTime + 0.02;
  // two struck bars, a fifth apart, the way a repeater tells the hour
  [[784, 0], [1175, 0.34]].forEach(([tone = 784, after = 0]) => {
    if (!sound) return;
    for (const [part, loud] of [[1, 0.2], [2.76, 0.05], [5.4, 0.018]] as const) {
      const o = sound.createOscillator(), g = sound.createGain();
      o.frequency.value = tone * part; g.gain.setValueAtTime(0, at + after); g.gain.linearRampToValueAtTime(loud, at + after + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, at + after + 2.2 / part);
      o.connect(g).connect(sound.destination); o.start(at + after); o.stop(at + after + 2.4);
    }
  });
}
let light: WakeLockSentinel | null = null;
async function hold(on: boolean): Promise<void> {
  try {
    if (!on) { await light?.release(); light = null; return; }
    if (!light && 'wakeLock' in navigator && document.visibilityState === 'visible') { light = await navigator.wakeLock.request('screen'); light.addEventListener('release', () => { light = null; }); }
  } catch { light = null; }
}

// ---- running
function begin(work: Work, minutes: number, t: Pick<Target, 'type' | 'id' | 'name' | 'area'>): void {
  run = { work, start: Date.now(), asked: minutes, rested: 0, since: null, item: t.type === 'item' ? t.id : null, habit: t.type === 'habit' ? t.id : null, name: t.name, area: t.area };
  finished = null; wake(); keep(); void hold(true); haptic(true);
  if (location.hash === '#/focus') render(); else go('focus');
}
export function start(): void {
  const t = target(), h = t.type === 'habit' ? state.habits.find((x) => x.id === t.id) : undefined;
  begin(h?.seed === 'respiratie' ? 'breath' : 'work', asked, t);
}
/** Ends what runs. The minutes are written down whether it reached its end or was cut short. */
function finish(early: boolean): void {
  const r = run;
  if (!r) return;
  const minutes = Math.min(r.asked, passed(r)), end = r.start + r.rested + minutes * 6e4, k = dayAt(r.start, state), at = minuteIn(k, end);
  run = null; keep(); void hold(false);
  let session: Session | null = null;
  if (r.work !== 'break' && minutes >= 1) {
    session = { day: k, start: r.start, minutes: Math.round(minutes * 10) / 10, asked: r.asked, item: r.item, habit: r.habit, name: r.name, area: r.area };
    const h = r.work === 'breath' ? state.habits.find((x) => x.id === r.habit) : undefined;
    if (h) setValue(h, k, (markOf(h, k, state)?.v ?? 0) + Math.round(minutes), state, at); else record(session, at, state);
    save();
  }
  finished = early && !session ? null : { session, run: r, early };
  if (!early) { chime(); haptic(true); }
  render();
}
/** Called often while something runs; true when the page has to be drawn again. */
export function beat(): boolean {
  if (!run || run.since !== null || passed(run) < run.asked) return false;
  finish(false);
  return true;
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && run && run.since === null) void hold(true); });

// ---- the breath: two short breaths in, a long one out
const BREATH = 9.5;
export function breathNow(): { size: number; word: string } | null {
  if (run?.work !== 'breath' || run.since !== null) return null;
  const t = (passed(run) * 60) % BREATH, ease = (x: number) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(x, 0, 1));
  if (t < 2.4) return { size: 0.78 * ease(t / 2.4), word: 'Inspiră' };
  if (t < 3.6) return { size: 0.78 + 0.22 * ease((t - 2.4) / 1.2), word: 'Încă puțin' };
  return { size: 1 - ease((t - 3.6) / 5.6), word: 'Expiră lung' };
}

const two = (n: number) => String(n).padStart(2, '0');
/** The time left, every digit in a cell of its own, so that it stands still while it runs. */
export function digits(): string {
  const left = run ? Math.max(0, run.asked - passed(run)) * 60 : asked * 60, all = Math.ceil(left - 0.05), m = Math.floor(all / 60);
  return [...`${m < 100 ? two(m) : m}:${two(all % 60)}`].map((c) => `<i${c === ':' ? ' class="dots"' : ''}>${c}</i>`).join('');
}

function idle(): string {
  const all = targets(), t = target(), k = today(), done = minutesOn(k, state), week = weekMinutes(k, state), most = Math.max(60, ...week), best = bestHours(state), slow = drift(state), total = week.reduce((a, b) => a + b, 0), now = weekday(k);
  const rows = [...all, NOTHING].map((x) => `<li class="row" data-key="f:${x.type}${x.id}"><button class="line pick" role="radio" aria-checked="${x.type === t.type && x.id === t.id}" data-act="aim" data-type="${x.type}" data-id="${x.id}" data-long="${x.long}"><i class="place${x.type === t.type && x.id === t.id ? ' on' : ''}" style="--c:var(--a${x.area})"></i><span><b>${esc(x.type === 'none' ? 'Altceva' : x.name)}</b><small>${esc(x.resume ? `ai rămas la: ${x.resume}` : x.line)}</small></span></button></li>`).join('');
  return `<div class="acts center">${[25, 50, 90].map((n) => chip(`${n} min`, asked === n, `data-act="asked" data-to="${n}"`)).join('')}${[25, 50, 90].includes(asked) ? '' : chip(`${asked} min`, true, `data-act="asked" data-to="${asked}"`)}</div><p class="hint center">Trage de inel pentru altă durată.</p>
<button class="wide" data-act="run">Pornește</button>
${t.resume ? `<p class="lead">Ai rămas la: ${esc(t.resume)}</p>` : ''}
<section class="block"><header><h2>La ce lucrezi</h2></header><ul class="rows" role="radiogroup">${rows}</ul></section>
<section class="block"><header><h2>Săptămâna asta</h2><p>${span(total)}</p></header><div class="bars" role="img" aria-label="${esc(week.map((n, i) => `${DAY_LETTERS[i] ?? ''} ${span(n)}`).join(', '))}">${week.map((n, i) => `<div class="${i === now ? 'now' : ''}"><b>${n ? Math.round(n) : ''}</b><i style="--v:${(n / most).toFixed(3)}"></i><em>${DAY_LETTERS[i]}</em></div>`).join('')}</div>
<p class="hint">${done ? `Azi: ${span(done)}. ` : ''}${best ? `Cel mai mult lucrezi între ${clock(best.from)} și ${clock(best.to)}. ` : ''}${slow > 1.15 ? `Lucrurile îți iau de ${slow.toLocaleString('ro-RO', { maximumFractionDigits: 1 })} ori cât scrii în plan, așa că „Așază-mi ziua” le lasă mai mult loc.` : ''}</p></section>`;
}
function running(r: Run): string {
  const paused = r.since !== null;
  if (r.work === 'break') return `<div class="acts center"><button class="pill" data-act="stop">Gata pauza</button></div><p class="hint center">Ridică-te, bea apă, privește departe. Mesajele pot să aștepte.</p>`;
  if (r.work === 'breath') return `<p class="hint center">Inspiră pe nas, mai trage puțin aer deasupra, apoi dă-l afară încet, pe gură.</p><div class="acts center"><button class="pill" data-act="stop">Mă opresc</button></div>`;
  return `<div class="acts center"><button class="pill full" data-act="${paused ? 'go-on' : 'hold'}">${paused ? 'Continuă' : 'Pauză'}</button><button class="pill" data-act="stop">Mă opresc</button></div>
<form class="park" data-form="park"><label for="park">Ți-a venit altceva în minte?</label><div class="inline"><input id="park" type="text" maxlength="160" enterkeyhint="done" autocomplete="off" placeholder="Scrie și întoarce-te" ><button class="pill" type="submit">Păstrează</button></div></form>`;
}
/** After a long break comes a long round. */
const roundAfter = (rest: number) => (rest >= 10 ? 50 : 25);
function after(f: Finished): string {
  const { run: r, session: s, early } = f, i = r.item ? state.items.find((x) => x.id === r.item) : undefined, m = s ? Math.max(1, Math.round(s.minutes)) : 0, rest = r.asked >= 80 ? 20 : r.asked >= 45 ? 10 : 5;
  if (r.work === 'break') return `<section class="after"><h2>Pauza s-a terminat</h2><button class="wide" data-act="again">Încă ${roundAfter(r.asked)} de minute</button><div class="acts center"><button class="quiet" data-act="leave">Gata pe azi</button></div></section>`;
  if (r.work === 'breath') return `<section class="after"><h2>${count(m, 'minut', 'minute')} de respirație</h2><p class="lead">Bifa e pusă. Rămâi puțin așa înainte de altceva.</p><button class="wide" data-act="leave">Gata</button></section>`;
  const done = !i || (i.repeat ? i.over[today()]?.done === true : i.done);
  return `<section class="after"><h2>${count(m, 'minut', 'minute')} de ${isWork(r.habit, state) ? 'concentrare' : esc(r.name.toLocaleLowerCase('ro'))}</h2>
${i && !done ? `<div class="acts center"><button class="pill full" data-act="after-done">${esc(i.name)}: gata</button></div>
<form class="park" data-form="resume" data-id="${i.id}"><label for="resume">${early ? 'Unde ai rămas?' : 'Dacă nu e gata, unde ai rămas?'}</label><div class="inline"><input id="resume" type="text" maxlength="200" enterkeyhint="done" autocomplete="off" value="${esc(i.resume)}" placeholder="Primul pas de data viitoare"><button class="pill" type="submit">Păstrează</button></div></form>` : ''}
<button class="wide${i && !done ? ' soft' : ''}" data-act="rest" data-long="${rest}">Pauză de ${rest === 20 ? '20 de' : rest} minute</button><div class="acts center"><button class="pill" data-act="again">Încă o rundă</button><button class="quiet" data-act="leave">Gata pe acum</button></div></section>`;
}

/** Only the ring takes the finger; the middle of the dial still scrolls the page. */
const ringPath = (r: number) => { const loop = (q: number) => `M${r - q} ${r}a${q} ${q} 0 1 0 ${q * 2} 0a${q} ${q} 0 1 0 ${-q * 2} 0Z`; return `path(evenodd,'${loop(r)}${loop(Math.round(r * 0.56))}')`; };
export function focusHtml(safeTop: number): string {
  const spot = spotOf('focus', safeTop), r = run, name = r ? (r.work === 'break' ? 'Pauză' : r.name) : finished ? '' : target().name, b = breathNow();
  return `<section class="stage" style="height:${spot.height.toFixed(0)}px"><header class="top"><h1>${r?.work === 'break' ? 'Pauză' : 'Focus'}</h1>${r ? `<a class="round" href="#/azi" aria-label="Înapoi la azi, cronograful merge mai departe">${ICON.down}</a>` : ''}</header>
<div class="ringtouch" id="ringtouch" style="top:${(spot.y - spot.r).toFixed(1)}px;width:${(spot.r * 2).toFixed(1)}px;height:${(spot.r * 2).toFixed(1)}px;clip-path:${ringPath(spot.r)}"></div>
<div class="inlay time${r?.since ? ' still' : ''}" style="top:${spot.y}px;--r:${spot.r.toFixed(1)}"><b id="digits" role="timer" aria-label="Timp rămas">${digits()}</b><span>${esc(r?.since ? 'În pauză' : b ? b.word : name)}</span>${r?.work === 'breath' ? '<i class="lung" id="lung"></i>' : ''}</div></section>
${r ? running(r) : finished ? after(finished) : idle()}`;
}

/** The ring is a crown to turn: the finger on it sets the length, five minutes at a time. */
export function bindRing(app: HTMLElement, moved: () => void): void {
  let on = false, last = 0;
  const angle = (ev: PointerEvent) => { const box = document.getElementById('ringtouch')?.getBoundingClientRect(); if (!box) return null; const x = ev.clientX - box.left - box.width / 2, y = box.top + box.height / 2 - ev.clientY, r = Math.hypot(x, y) / (box.width / 2); return { r, m: ((Math.atan2(x, y) / (2 * Math.PI)) * 60 + 60) % 60 }; };
  const set = (m: number) => {
    // past the top, one turn more or one less
    const turns = Math.floor(last / 60), near = [turns - 1, turns, turns + 1].map((t) => t * 60 + m).sort((a, b) => Math.abs(a - last) - Math.abs(b - last))[0] ?? m;
    last = clamp(near, 1, 120);
    const next = clamp(Math.round(last / 5) * 5, 5, 120);
    if (next !== asked) { asked = next; haptic(); moved(); }
  };
  app.addEventListener('pointerdown', (ev) => {
    if (run || finished || !(ev.target instanceof Element) || !ev.target.closest('#ringtouch')) return;
    const a = angle(ev);
    if (!a || a.r < 0.56) return;
    on = true; last = asked; ev.target.setPointerCapture(ev.pointerId); set(a.m);
  });
  app.addEventListener('pointermove', (ev) => { if (on) { const a = angle(ev); if (a) set(a.m); } });
  for (const name of ['pointerup', 'pointercancel'] as const) app.addEventListener(name, () => { if (on) { on = false; render(); } });
}

export const focusActs: Record<string, (d: DOMStringMap) => void> = {
  /** From any page: the thing beside the button becomes the one the chronograph runs for. */
  start(d) { const { id, type } = d; if (id && (type === 'item' || type === 'habit')) { aim(type, id, Number(d['long']) || 25); start(); } },
  run: start,
  asked(d) { asked = clamp(Number(d['to']) || 25, 1, 120); haptic(); render(); },
  aim(d) { const { type, id = '' } = d; if (type === 'item' || type === 'habit' || type === 'none') { chosen = { type, id }; const long = Number(d['long']); asked = type === 'none' ? 25 : long >= 5 && long <= 120 ? long : long > 120 ? 90 : 10; haptic(); render(); } },
  hold() { if (run && run.since === null) { run.since = Date.now(); keep(); haptic(); void hold(false); render(); } },
  'go-on'() { if (run?.since) { run.rested += Date.now() - run.since; run.since = null; keep(); wake(); haptic(); void hold(true); render(); } },
  stop() { finish(true); },
  /** The break remembers what came before it, so that the next round finds it even after the app was closed. */
  rest(d) { const r = finished?.run; begin('break', Number(d['long']) || 5, { type: r?.item ? 'item' : r?.habit ? 'habit' : 'none', id: r?.item ?? r?.habit ?? '', name: 'Pauză', area: 5 }); },
  /** Another round for the same thing, unless it is finished by now. */
  again() {
    const r = finished?.run, i = r?.item ? state.items.find((x) => x.id === r.item) : undefined, h = r?.habit ? state.habits.find((x) => x.id === r.habit) : undefined;
    const over = r?.item ? !i || (i.repeat ? i.over[today()]?.done === true : i.done) : !!r?.habit && !h;
    finished = null; asked = r?.work === 'work' ? Math.max(10, Math.round(r.asked)) : roundAfter(r?.asked ?? 0);
    if (!r || over) start(); else begin('work', asked, i ? { ...i, type: 'item' } : h ? { ...h, type: 'habit' } : NOTHING);
  },
  leave() { finished = null; render(); },
  'after-done'() { const i = state.items.find((x) => x.id === finished?.run.item); if (i) { haptic(true); act(() => toggleItem(i, today()), `${i.name}: făcut`); } },
};
export const focusForms: Record<string, (form: HTMLFormElement) => void> = {
  park(form) {
    const box = form.querySelector('input'), words = box?.value.trim() ?? '';
    if (!box || !words) return;
    const x = understand(words, today());
    box.value = ''; box.blur(); haptic();
    act(() => addItem({ name: x.name || words, area: x.area ?? areaOf(words) ?? 0, day: x.day, at: x.at, long: x.long ?? 15, repeat: x.repeat }, false, state));
    toast('Păstrat. Înapoi la treabă.');
  },
  resume(form) {
    const i = state.items.find((x) => x.id === form.dataset['id']), box = form.querySelector('input');
    if (!i || !box) return;
    box.blur();
    act(() => { i.resume = box.value.trim().slice(0, 200); });
    toast('Data viitoare începi de acolo.');
  },
};
