/* The habits: this week as strings of pearls, what comes next, and half a year at a glance. */
import type { Seed } from '../logic/catalogue.ts';
import { asks, dayScore, goalOn, kept, look, markOf, streak, weekState } from '../logic/habits.ts';
import { add, count, DAY_LETTERS, longDate, monday, monthName, shortDate, weekFrom, type DayKey } from '../logic/time.ts';
import type { Habit } from '../logic/types.ts';
import { spotOf } from '../dial/stage.ts';
import { seedFor, state, today, ui } from './core.ts';
import { esc } from './dom.ts';
import { dayNumber, ICON, pearl } from './parts.ts';

export function runText(h: Habit, k: DayKey): string {
  const s = streak(h, k, state);
  if (s.weeks) return s.now ? `${count(s.now, 'săptămână', 'săptămâni')} la rând` : 'prima săptămână';
  return s.now > 1 ? `${count(s.now, 'zi', 'zile')} la rând` : s.now ? 'o zi' : 'de la capăt';
}

/** One habit over a week. Between two kept days the thread is pulled tight. */
function string(h: Habit, week: DayKey[], now: DayKey): string {
  const cells = week.map((k, i) => {
    const l = look(h, k, state), before = i ? week[i - 1] : undefined, tied = kept(l) && before !== undefined && kept(look(h, before, state)), late = k > now;
    const asked = asks(h, k, state) || kept(l), goal = goalOn(h, k);
    if (!asked || late) return `<span class="cell${asked ? ' ahead' : ' none'}"><i></i></span>`;
    return `<span class="cell${tied ? ' tied' : ''}${k === now ? ' now' : ''}" style="--n:${i}">${pearl(l, h.area, `${h.name}, ${longDate(k)}`, `data-act="tick" data-id="${h.id}" data-day="${k}"`, goal ? Math.min(1, (markOf(h, k, state)?.v ?? 0) / goal) : 0)}</span>`;
  }).join('');
  const w = weekState(h, week.includes(now) ? now : week[6] ?? now, state);
  return `<li class="string" data-key="w:${h.id}"><button class="head" data-act="habit" data-id="${h.id}"><b>${esc(h.name)}</b><small>${w ? `${w.done} din ${w.times}` : runText(h, now)}</small></button><div class="thread" style="--c:var(--a${h.area})">${cells}</div></li>`;
}

/** Half a year in squares: the fuller the day, the brighter. */
function year(now: DayKey): string {
  const first = add(monday(now), -25 * 7), cells: string[] = [];
  let days = 0, ticks = 0;
  for (let i = 0; i < 26 * 7; i++) {
    const k = add(first, i);
    if (k > now || !state.born || k < state.born) { cells.push('<i class="off"></i>'); continue; }
    const { done, due } = dayScore(k, state);
    days++; ticks += done;
    cells.push(`<i style="--v:${(due ? done / due : 0).toFixed(2)}" title="${esc(`${shortDate(k)}: ${done} din ${due}`)}"></i>`);
  }
  const said = `${count(ticks, 'bifă', 'bife')} în ${count(days, 'zi', 'zile')}`;
  // a month is named over the week its first day falls in; one that has barely begun at the right edge has no room for it
  const months = Array.from({ length: 24 }, (_, w) => weekFrom(add(first, w * 7)).find((k) => k.endsWith('-01'))).flatMap((k, w) => (k ? [`<span style="grid-column:${w + 1} / span 4">${monthName(k).slice(0, 3)}</span>`] : [])).join('');
  return `<section class="block"><header><h2>Ultima jumătate de an</h2></header><div class="months" aria-hidden="true">${months}</div><div class="year" role="img" aria-label="${esc(said)}">${cells.join('')}</div><p class="under"><span>${said}</span><span class="scale" aria-hidden="true">nimic <i style="--v:0"></i><i style="--v:.35"></i><i style="--v:.7"></i><i style="--v:1"></i> tot</span></p></section>`;
}

const seedLine = (s: Seed) => `<li class="seed" data-key="s:${s.id}"><button class="line" data-act="seed" data-id="${s.id}"><span><b>${esc(s.name)}</b><small>${esc(s.line)}</small></span></button><button class="pill" data-act="begin" data-id="${s.id}">Adaugă</button></li>`;

export function weekName(week: DayKey, now: DayKey): string {
  const last = add(week, 6);
  if (week === monday(now)) return 'Săptămâna asta';
  if (week === add(monday(now), -7)) return 'Săptămâna trecută';
  return `${dayNumber(week)}${monthName(week) === monthName(last) ? '' : ` ${monthName(week)}`} – ${shortDate(last)}`;
}

export function habitsHtml(safeTop: number): string {
  const now = today(), week = weekFrom(ui.week), last = week[6] ?? now, spot = spotOf('habits', safeTop), { done, due } = dayScore(now, state);
  const live = state.habits.filter((h) => h.since <= last && (!h.until || h.until >= ui.week)), queue = state.queue.flatMap((id) => { const s = seedFor(id); return s && !state.habits.some((h) => h.seed === id && !h.until) ? [s] : []; });
  return `<section class="stage" style="height:${spot.height.toFixed(0)}px"><header class="top"><h1>Obiceiuri</h1><a class="word" href="#/bilant">Bilanț</a></header>
<div class="inlay" style="top:${spot.y}px"><b data-num="${done}">${done}</b><span>din ${due} azi</span></div></section>
<section class="block tight"><header class="pager"><button class="round" data-act="week" data-by="-7" aria-label="Săptămâna dinainte"${state.born && ui.week <= state.born ? ' disabled' : ''}>${ICON.left}</button><h2>${weekName(ui.week, now)}</h2><button class="round" data-act="week" data-by="7" aria-label="Săptămâna următoare"${ui.week === monday(now) ? ' disabled' : ''}>${ICON.right}</button></header>
<div class="letters" aria-hidden="true">${week.map((k, i) => `<span class="${k === now ? 'on' : ''}">${DAY_LETTERS[i]}<small>${dayNumber(k)}</small></span>`).join('')}</div>
${live.length ? `<ul class="strings">${live.map((h) => string(h, week, now)).join('')}</ul>` : '<p class="empty">Niciun obicei încă. Alege unul de mai jos.</p>'}</section>
${queue.length ? `<section class="block" data-key="queue"><header><h2>Intră pe rând</h2></header><p class="lead">Când cele începute se țin, primul de aici îți e propus pe pagina Azi. Dacă nu vrei să aștepți, îl adaugi acum.</p><ul class="rows">${queue.map(seedLine).join('')}</ul></section>` : ''}
<section class="block two"><button class="pill" data-act="catalogue">Toate obiceiurile</button><button class="pill" data-act="own">Fă unul al tău</button></section>
${year(now)}`;
}
