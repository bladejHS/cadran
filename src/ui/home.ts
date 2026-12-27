/* The first page: the picture of this moment, what is on now, the day in four numbers, and every part of the app
   in one panel, each with the one thing worth seeing there. */
import { report } from '../logic/coach.ts';
import { minutesOn, weekMinutes } from '../logic/focus.ts';
import { openGoals, progress } from '../logic/goals.ts';
import { dayScore, reserve } from '../logic/habits.ts';
import { promptOf } from '../logic/journal.ts';
import { behind, slots } from '../logic/plan.ts';
import { tipOf } from '../logic/tips.ts';
import { add, between, count, dateOf, keyOf, longDate, monday, MONTHS, span, upper, weekFrom, weekday, type DayKey } from '../logic/time.ts';
import { minute, state, today } from './core.ts';
import { esc } from './dom.ts';
import { goalLine } from './goals.ts';
import { aliveIn, lettersOf, stringOf } from './habits.ts';
import { greeting, skyHtml } from './hero.ts';
import { moodRow } from './journal.ts';
import { grid } from './month.ts';
import { someNotes } from './notes.ts';
import { ICON, LOGO, meter, ring, source } from './parts.ts';
import { photo } from './photos.ts';
import { cardHtml, listHtml, readingHtml, shiftLine } from './today.ts';

const more = (href: string, label = 'Toate') => `<a class="more" href="#/${href}">${label}</a>`;

function hero(k: DayKey, m: number): string {
  const own = photo('cover') !== null;
  return `<section class="hero${own ? ' own' : ''}" data-key="hero">${own ? '<i class="cover" aria-hidden="true"></i>' : skyHtml(k, m)}<div class="hero-top"><span class="brand">${LOGO}<b>Cadran</b></span><a class="round glass" href="#/setari" aria-label="Setări">${ICON.gear}</a></div><div class="hero-text"><p>${greeting(m)}</p><h1>${upper(longDate(k))}</h1><small>${esc(shiftLine(k))}</small></div></section>
<section class="panel moment" data-key="now"><div class="reading" id="reading">${readingHtml(m)}</div></section>`;
}

function stats(k: DayKey): string {
  const all = slots(k, state), done = all.filter((x) => x.done).length, habits = dayScore(k, state), live = openGoals(state), mean = live.length ? live.reduce((a, g) => a + progress(g), 0) / live.length : 0;
  const mins = minutesOn(k, state), week = weekMinutes(k, state), most = Math.max(30, ...week), now = weekday(k), held = Math.round(reserve(k, state) * 100), total = week.reduce((a, b) => a + b, 0);
  const tile = (href: string, icon: string, tone: number, label: string, value: string, sub: string, foot: string) => `<a class="stat" href="#/${href}" style="--c:var(--a${tone})"><span class="ic">${icon}</span><b>${value}</b><span class="label">${label}</span><small>${sub}</small>${foot}</a>`;
  const bars = `<span class="spark" aria-hidden="true">${week.map((n, i) => `<i class="${i === now ? 'now' : ''}" style="--v:${(n / most).toFixed(3)}"></i>`).join('')}</span>`;
  return `<section class="stats" data-key="stats">${tile('sarcini', ICON.tasks, 0, 'Sarcini azi', `${done}/${all.length}`, !all.length ? 'nimic pus încă' : done === all.length ? 'toate gata' : `${all.length - done} rămase`, meter(all.length ? done / all.length : 0))}
${tile('obiceiuri', ICON.habits, 5, 'Obiceiuri azi', `${habits.done}/${habits.due}`, `${held}% în ultimele 7 zile`, meter(habits.due ? habits.done / habits.due : 0))}
${tile('obiective', ICON.goals, 2, 'Obiective', live.length ? `${Math.round(mean * 100)}%` : '–', live.length ? `în medie, ${count(live.length, 'activ', 'active')}` : 'niciunul încă', meter(mean))}
${tile('focus', ICON.focus, 4, 'Focus azi', `${mins} min`, total ? `${span(total)} săptămâna asta` : 'nimic încă săptămâna asta', bars)}</section>`;
}

function habitsPanel(k: DayKey): string {
  const week = weekFrom(k), live = aliveIn(week).filter((h) => !h.until || h.until >= k);
  return `<section class="panel" data-key="h-week"><header class="ph"><h2>Obiceiurile săptămânii</h2>${more('obiceiuri')}</header>${live.length ? `${lettersOf(week, k)}<ul class="strings">${live.map((h) => stringOf(h, week, k)).join('')}</ul>` : '<p class="lead">Niciun obicei încă.</p><button class="wide soft" data-act="catalogue">Alege din catalog</button>'}</section>`;
}

function goalsPanel(k: DayKey): string {
  const live = openGoals(state);
  return `<section class="panel" data-key="g-home"><header class="ph"><h2>Obiective</h2>${live.length ? more('obiective') : ''}</header>${live.length ? `<ul class="goal-list">${live.slice(0, 4).map((g) => goalLine(g, k)).join('')}</ul>` : '<p class="lead">Ce vrei să atingi în lunile care vin? Un obiectiv împărțit în pași mici, legat de obiceiurile care îl duc.</p><button class="wide soft" data-act="goal-new">Alege un obiectiv</button>'}</section>`;
}

/** The week so far in three rings: the habits, the three things of each day, the days closed in the evening. */
function weekPanel(k: DayKey): string {
  const from = monday(k), r = report(from, k, state), days = between(from, k) + 1, closed = Array.from({ length: days }, (_, i) => add(from, i)).filter((d) => state.closed[d]).length;
  const one = (share: number, color: string, inside: string, label: string) => `<div class="ringbox">${ring(share, color, `<text x="50" y="50">${inside}</text>`)}<span>${label}</span></div>`;
  return `<section class="panel" data-key="w-rings"><header class="ph"><h2>Săptămâna ta</h2>${more('bilant', 'Bilanț')}</header><div class="rings">${one(r.share, 'var(--a5)', `${Math.round(r.share * 100)}%`, 'obiceiuri')}${one(r.tops.set ? r.tops.done / r.tops.set : 0, 'var(--a0)', `${r.tops.done}/${r.tops.set}`, 'lucruri importante')}${one(closed / days, 'var(--a4)', `${closed}/${days}`, 'zile închise')}</div></section>`;
}

function journalPanel(k: DayKey): string {
  const e = state.journal[k], text = e?.text.trim() ?? '';
  return `<section class="panel" data-key="j-home"><header class="ph"><h2>Jurnal</h2>${more('jurnal', text ? 'Deschide' : 'Scrie')}</header><p class="hint">Cum a fost ziua?</p>${moodRow(k, e?.mood ?? null)}${text ? `<p class="excerpt">${esc(text.slice(0, 180))}${text.length > 180 ? '…' : ''}</p>` : `<a class="prompt" href="#/jurnal">${ICON.bulb}<span>${esc(promptOf(k))}</span></a>`}</section>`;
}

function notesPanel(): string {
  const list = someNotes(3);
  return `<section class="panel" data-key="n-home"><header class="ph"><h2>Notițe</h2>${state.notes.length ? more('notite') : ''}</header><form class="inline" data-form="note"><input type="text" name="text" maxlength="600" enterkeyhint="done" autocomplete="off" placeholder="O idee rapidă" aria-label="O notiță nouă"><button class="pill" type="submit">Păstrează</button></form>${list ? `<ul class="quick-notes">${list}</ul>` : ''}</section>`;
}

function monthPanel(k: DayKey): string {
  const first = `${k.slice(0, 8)}01`, d = dateOf(first), after = dateOf(first);
  after.setMonth(after.getMonth() + 1);
  const weeks = Math.ceil((between(monday(first), add(keyOf(after), -1)) + 1) / 7);
  return `<section class="panel" data-key="m-home"><header class="ph"><h2>${upper(MONTHS[d.getMonth()] ?? '')} ${d.getFullYear()}</h2><button class="round" data-act="month" aria-label="${state.shiftWork ? 'Luna și turele' : 'Luna întreagă'}">${ICON.calendar}</button></header>${grid(monday(first), weeks, first.slice(0, 7))}</section>`;
}

function toolsPanel(k: DayKey): string {
  const late = behind(k, state).length;
  const tool = (icon: string, name: string, data: string) => `<button class="tool-mini" ${data}><span class="ic">${icon}</span><b>${name}</b></button>`;
  return `<section class="panel" data-key="t-home"><header class="ph"><h2>Unelte</h2>${more('unelte')}</header><div class="tool-row">${tool(ICON.breath, 'Respiră 5 minute', 'data-act="breathe"')}${tool(ICON.inbox, 'Golește-ți mintea', 'data-act="dump"')}${tool(ICON.top, 'Cele trei de azi', `data-act="tops" data-day="${k}"`)}${late ? tool(ICON.branch, count(late, 'rămas din urmă', 'rămase din urmă'), 'data-act="tool-behind"') : tool(ICON.moon, 'Închide ziua', 'data-act="night"')}</div></section>`;
}

function tipPanel(k: DayKey): string {
  const t = tipOf(k);
  return `<section class="panel tip${photo('card') ? ' own' : ''}" data-key="tip"><i class="tip-photo" aria-hidden="true"></i><div><header class="ph"><h2>Ideea zilei</h2></header><p>${esc(t.text)}</p>${source(t.source, t.link)}</div></section>`;
}

export function homeHtml(): string {
  const k = today(), m = minute();
  return `${hero(k, m)}${cardHtml(k, m)}${stats(k)}
<div class="cols"><div class="col">${listHtml(k, m, 'Azi')}${habitsPanel(k)}${goalsPanel(k)}</div><div class="col">${weekPanel(k)}${journalPanel(k)}${notesPanel()}${monthPanel(k)}${toolsPanel(k)}${tipPanel(k)}</div></div>
<p class="hint center foot">Totul stă doar pe telefonul acesta.</p>`;
}
