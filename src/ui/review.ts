/* The week looked back on: what held, what did not, by which shift, and what to change with one tap. */
import { byShift, report, type Line } from '../logic/coach.ts';
import { add, clock, count, DAY_LETTERS, longDate, monday, span, upper } from '../logic/time.ts';
import { spotOf } from '../dial/stage.ts';
import { state, today, ui } from './core.ts';
import { esc } from './dom.ts';
import { ICON } from './parts.ts';
import { weekName } from './habits.ts';

const percent = (done: number, due: number) => Math.round((due ? done / due : 0) * 100);
const line = (l: Line) => {
  const now = percent(l.done, l.due), was = l.before === null ? null : Math.round(l.before * 100), gap = was === null ? 0 : now - was;
  return `<li data-key="r:${l.habit.id}" style="--c:var(--a${l.habit.area});--v:${(l.done / l.due).toFixed(3)}"><button data-act="habit" data-id="${l.habit.id}"><b>${esc(l.habit.name)}</b><small>${l.done} din ${l.due}${Math.abs(gap) >= 10 ? `, ${gap > 0 ? 'în urcare' : 'în scădere'}` : ''}</small><i></i></button></li>`;
};

export function reviewHtml(safeTop: number): string {
  const now = today(), spot = spotOf('review', safeTop), week = ui.review, r = report(week, now, state), held = Math.round(r.share * 100), shifts = byShift(now, state).filter((x) => x.days >= 2), first = state.born ? monday(state.born) : monday(now);
  const dish = (title: string, list: string[]) => (list.length ? `<section class="part"><h3>${title}</h3><ul class="notes">${list.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>` : '');
  return `<section class="stage" style="height:${spot.height.toFixed(0)}px"><header class="top"><h1>Bilanț</h1><a class="word" href="#/obiceiuri">Obiceiuri</a></header>
<div class="inlay" style="top:${spot.y}px"><b><span data-num="${held}">${held}</span>%</b><span>din bife</span></div></section>
<section class="block tight"><header class="pager"><button class="round" data-act="review-by" data-by="-7" aria-label="Săptămâna dinainte"${week <= first ? ' disabled' : ''}>${ICON.left}</button><h2>${weekName(week, now)}</h2><button class="round" data-act="review-by" data-by="7" aria-label="Săptămâna următoare"${week >= monday(now) ? ' disabled' : ''}>${ICON.right}</button></header>
${r.due ? `<div class="days" role="img" aria-label="${esc(r.days.map((d) => `${longDate(d.day)}: ${d.done} din ${d.due}`).join('; '))}">${DAY_LETTERS.map((l, i) => { const d = r.days.find((x) => x.day === add(r.from, i)); return `<div class="${d && d.day === now ? 'now' : ''}"><i style="--v:${d && d.due ? (d.done / d.due).toFixed(3) : 0}"${d ? '' : ' class="off"'}></i><b>${d ? `${d.done}/${d.due}` : ''}</b><em>${l}</em></div>`; }).join('')}</div>` : '<p class="empty">În săptămâna asta nu e încă nimic de numărat.</p>'}
${dish('Ce a mers', r.good)}${dish('Ce nu a mers', r.bad)}
${r.next.length ? `<section class="part"><h3>Ce schimbi</h3>${r.next.map((n) => `<div class="note" data-key="${n.id}"><p>${esc(n.text)}</p><div class="acts">${n.act ? `<button class="pill full" data-act="follow" data-id="${n.id}" data-code="${n.act.code}">${esc(n.act.label)}</button>` : ''}<button class="quiet" data-act="dismiss" data-id="${n.id}">Las așa</button></div></div>`).join('')}</section>` : ''}
${r.lines.length ? `<section class="part"><h3>Obicei cu obicei</h3><ul class="gauges">${[...r.lines].sort((a, b) => b.done / b.due - a.done / a.due).map(line).join('')}</ul></section>` : ''}
${shifts.length > 1 ? `<section class="part"><h3>Pe ture, în ultimele opt săptămâni</h3><ul class="gauges">${shifts.map((x) => `<li style="--c:var(--metal);--v:${(x.done / x.due).toFixed(3)}"><div><b>${esc(x.name)}</b><small>${percent(x.done, x.due)}%, ${count(x.days, 'zi', 'zile')}${x.easy ? ', varianta scurtă' : ''}</small><i></i></div></li>`).join('')}</ul></section>` : ''}
${r.focus || r.tops.set ? `<div class="figures">${r.focus ? `<div><b>${span(r.focus)}</b><span>de concentrare</span></div>` : ''}${r.tops.set ? `<div><b>${r.tops.done} din ${r.tops.set}</b><span>lucruri importante</span></div>` : ''}${r.wake && !state.shiftWork ? `<div><b>${clock(r.wake.mean)}</b><span>trezirea obișnuită</span></div>` : ''}</div>` : ''}
${goods()}</section>`;
}
/** The good things written at the end of the days, the latest first. */
function goods(): string {
  const list = Object.entries(state.closed).filter(([, c]) => c.good).sort((a, b) => b[0].localeCompare(a[0])).slice(0, 7);
  return list.length ? `<section class="part"><h3>Lucrurile bune scrise seara</h3><dl class="goods">${list.map(([k, c]) => `<dt>${upper(longDate(k))}</dt><dd>${esc(c.good).replace(/\n/g, '<br>')}</dd>`).join('')}</dl></section>` : '';
}
