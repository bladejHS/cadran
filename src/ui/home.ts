/* The first page holds only today: the date, what is on now, one piece of advice, three figures and the day as a list.
   Everything else lives in its own place, one tap away. */
import { minutesOn } from '../logic/focus.ts';
import { dayScore } from '../logic/habits.ts';
import { slots } from '../logic/plan.ts';
import { tipOf } from '../logic/tips.ts';
import { longDate, span, upper, type DayKey } from '../logic/time.ts';
import { minute, state, today } from './core.ts';
import { esc } from './dom.ts';
import { greeting } from './hero.ts';
import { source } from './parts.ts';
import { photo } from './photos.ts';
import { cardHtml, listHtml, readingHtml, shiftLine } from './today.ts';

function top(k: DayKey, m: number): string {
  const own = photo('cover') !== null ? '<i class="cover" aria-hidden="true"></i>' : '';
  return `<header class="dayhead" data-key="dayhead">${own}<p>${greeting(m)}</p><h1>${upper(longDate(k))}</h1><small>${esc(shiftLine(k))}</small></header>
<section class="panel moment" data-key="now"><div class="reading" id="reading">${readingHtml(m)}</div></section>`;
}

/** Three figures of the day, each one the door to its own place. */
function figures(k: DayKey): string {
  const all = slots(k, state), done = all.filter((x) => x.done).length, habits = dayScore(k, state), mins = minutesOn(k, state);
  const one = (href: string, value: string, label: string) => `<a class="figure" href="#/${href}"><b>${value}</b><span>${label}</span></a>`;
  return `<nav class="figures-row" data-key="figures" aria-label="Ziua în cifre">${one('sarcini', `${done}/${all.length}`, 'sarcini')}${one('obiceiuri', `${habits.done}/${habits.due}`, 'obiceiuri')}${one('focus', mins ? span(mins) : '0 min', 'focus')}</nav>`;
}

function tip(k: DayKey): string {
  const t = tipOf(k);
  return `<section class="panel tip${photo('card') ? ' own' : ''}" data-key="tip"><i class="tip-photo" aria-hidden="true"></i><div><header class="ph"><h2>Ideea zilei</h2></header><p>${esc(t.text)}</p>${source(t.source, t.link)}</div></section>`;
}

export function homeHtml(): string {
  const k = today(), m = minute();
  return `${top(k, m)}${cardHtml(k, m)}${figures(k)}${listHtml(k, m, 'Azi')}${tip(k)}
<p class="hint center foot">Totul stă doar pe telefonul acesta.</p>`;
}
