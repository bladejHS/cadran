/* What the app would say if it could speak: one thing at a time, from the marks and nothing else. Every change it
   proposes waits for a tap. */
import { seedOf, told } from './catalogue.ts';
import { minutesOn } from './focus.ts';
import { alive, chores, dayScore, goalOn, isEasy, isPaused, kept, lately, look, rate } from './habits.ts';
import { behind, clashes } from './plan.ts';
import { hourOf, shapeOf, shiftOn } from './rhythm.ts';
import { rota } from './rota.ts';
import { add, between, clock, count, DAY, DAYS, monday, near, num, shortDate, span, upper, weekFrom, type DayKey } from './time.ts';
import type { Habit, State } from './types.ts';

export interface Note { id: string; tone: 'good' | 'warn' | 'plain'; text: string; act?: { label: string; code: string } }
const q = (name: string) => `„${name}”`;
/** An answer of "not now" holds for two weeks; then the same advice may be given again. */
const quiet = (id: string, today: DayKey, s: State) => { const k = s.said[id]; return k !== undefined && between(k, today) < 14; };
export const amount = (n: number, h: Pick<Habit, 'kind' | 'unit'>) => (h.kind === 'check' ? '' : h.unit === 'min' ? `${num(n)} min` : `${num(n)}${h.unit ? ` ${h.unit}` : ''}`);

/** A target that has become easy goes up a step; one that is missed most days comes down. */
export function tune(h: Habit, today: DayKey, s: State): { up: boolean; goal: number } | null {
  const seed = seedOf(h.seed), goal = goalOn(h, today), changed = h.goals.at(-1)?.[0] ?? h.since;
  if (!seed?.step || isPaused(h, today)) return null;
  // the days on which the short version is all that is asked for say nothing about the target
  const last = lately(h, today, 21, s).filter((x) => x.day >= changed && !isEasy(h, x.day, s)).slice(0, 7);
  if (last.length < 7) return null;
  const full = last.filter((x) => x.look === 'done').length;
  if (full >= 6 && seed.top && goal < seed.top) return { up: true, goal: Math.min(seed.top, goal + seed.step) };
  const floor = Math.min(seed.start, h.goals[0]?.[1] ?? seed.start) - (seed.kind === 'time' ? seed.step : 0);
  return full <= 2 && goal - seed.step >= Math.max(seed.step, floor) ? { up: false, goal: goal - seed.step } : null;
}

/** The next habit of the list, once the ones already begun hold for a week. */
export function nextInLine(today: DayKey, s: State): string | null {
  const id = s.queue.find((x) => seedOf(x)), running = s.habits.filter((h) => alive(h, today) && !isPaused(h, today));
  if (!id || !s.born) return null;
  const newest = running.reduce((k, h) => (h.since > k ? h.since : k), s.born);
  if (between(newest, today) < 7) return null;
  const sums = running.map((h) => rate(h, add(today, -7), add(today, -1), today, s)), due = sums.reduce((n, x) => n + x.due, 0), done = sums.reduce((n, x) => n + x.done, 0);
  return !running.length || (due > 0 && done / due >= 0.75) ? id : null;
}

/** Every hour of the app hangs on the shifts, so their end is told a few days before it comes. */
function shiftsEnd(today: DayKey, s: State): Note | null {
  const last = Object.keys(s.shifts).sort().at(-1);
  if (!s.shiftWork || (last && between(today, last) > 2)) return null;
  const paint = { label: 'Pun turele', code: 'month' };
  if (!last) return { id: 'shifts:none', tone: 'warn', text: 'Nu ai pus încă nicio tură, așa că orele de somn și ale obiceiurilor sunt cele din zilele obișnuite.', act: paint };
  const end = last >= today ? `Turele sunt puse doar până ${near(last, today)}.` : `Turele puse s-au terminat ${between(last, today) === 1 ? 'ieri' : `pe ${shortDate(last)}`}.`;
  return rota(s) ? { id: `shifts:${last}`, tone: 'warn', text: `${end} Rotația se vede deja, așa că o pot continua pe trei luni.`, act: { label: 'Continuă rotația', code: 'rota' } }
    : { id: `shifts:${last}`, tone: 'warn', text: `${end} Pune-le pe următoarele, ca somnul și obiceiurile să se așeze după ele.`, act: paint };
}

/** Everything worth saying today, the most pressing first. */
export function notes(today: DayKey, now: number, s: State): Note[] {
  const ending = shiftsEnd(today, s), out: Note[] = ending ? [ending] : [], shape = shapeOf(today, s), tomorrow = shapeOf(add(today, 1), s), sleep = tomorrow.wake + DAY - shape.bed;
  // after the last night of a row the sleep is short on purpose: that is not between two shifts
  if (shape.shift && tomorrow.shift && sleep < s.need - 90 && now > shape.wake + 240) {
    out.push({ id: `sleep:${today}`, tone: 'warn', text: `Între ture ai loc de cel mult ${span(sleep)} de somn. Culcă-te la ${clock(shape.bed)}, iar la obiceiurile de seară ajunge varianta scurtă.` });
  }
  for (const k of [today, add(today, 1)]) for (const c of clashes(k, s)) {
    const when = c.slot.at === null ? '' : ` de la ${clock(c.slot.at)}`, where = `${c.why === 'shift' ? 'cade în tura' : 'cade în somnul'} de ${near(k, today)}`;
    out.push({ id: `clash:${c.slot.key}`, tone: 'warn', text: `${q(c.slot.item.name)}${when} ${where}.${c.at === null ? ' Nu mai încape în ziua aceea.' : ` Ar merge la ${clock(c.at)}.`}`, act: c.at === null ? { label: 'Îl deschid', code: `item:${c.slot.item.id}:${k}` } : { label: `Îl mut la ${clock(c.at)}`, code: `place:${c.slot.item.id}:${k}:${c.at}` } });
  }
  const day = chores(today, s, shape);
  for (const c of day) {
    // said when something can still be done about it, not in the morning about a habit of the evening
    if (kept(c.look) || c.week || c.at > now + 60) continue;
    const [one, two] = lately(c.habit, today, 2, s);
    if (one && two && !kept(one.look) && kept(two.look) && c.look === 'open') {
      out.push({ id: `twice:${c.habit.id}:${today}`, tone: 'warn', text: `${q(c.habit.name)} a lipsit ${between(one.day, today) === 1 ? 'ieri' : near(one.day, today)}. O dată nu strică nimic, de două ori la rând începe să se simtă.`, act: { label: 'Fac varianta scurtă', code: `small:${c.habit.id}` } });
    }
  }
  for (const c of day) if (c.week?.must && !kept(c.look)) {
    const { left, times, before } = c.week, wanted = times - before;
    out.push({ id: `must:${c.habit.id}:${today}`, tone: 'plain', text: `${q(c.habit.name)}: ${wanted > left ? `din cele ${times} de săptămâna asta mai încap ${left === 1 ? 'unul singur, azi' : `${left}, cu tot cu azi`}` : wanted === 1 ? 'mai e unul de făcut săptămâna asta, iar azi e ultima zi' : `mai sunt ${wanted} de făcut săptămâna asta și doar ${wanted} zile, cu tot cu azi`}.` });
  }
  const late = behind(today, s);
  if (late.length) out.push({ id: `behind:${today}`, tone: 'plain', text: late.length === 1 ? `A rămas din urmă: ${q(late[0]?.name ?? '')}.` : `Au rămas din urmă ${count(late.length, 'lucru', 'lucruri')}.`, act: { label: late.length === 1 ? 'Îl așez' : 'Le așez', code: 'behind' } });
  const copied = s.said['copied'] ?? s.born;
  if (copied && between(copied, today) >= 30) out.push({ id: 'copy', tone: 'plain', text: `${s.said['copied'] ? `Ultima copie a datelor e din ${shortDate(copied)}` : 'Nu ai făcut încă nicio copie a datelor'}, iar ele stau doar pe telefonul acesta.`, act: { label: 'Fac o copie', code: 'copy' } });
  for (const h of s.habits) {
    if (!alive(h, today)) continue;
    const t = tune(h, today, s);
    if (!t) continue;
    const said = amount(t.goal, h);
    out.push(t.up
      ? { id: `up:${h.id}:${t.goal}`, tone: 'good', text: `${q(h.name)} iese aproape zilnic. Urci ținta la ${said}?`, act: { label: `Urc la ${said}`, code: `goal:${h.id}:${t.goal}` } }
      : { id: `down:${h.id}:${t.goal}`, tone: 'plain', text: `${q(h.name)} iese rar la ținta de acum. Coboară la ${said} și crești de acolo.`, act: { label: `Cobor la ${said}`, code: `goal:${h.id}:${t.goal}` } });
  }
  const next = seedOf(nextInLine(today, s)), seed = next && told(next, s.shiftWork);
  if (seed) out.push({ id: `next:${seed.id}`, tone: 'good', text: `Ce ai început se ține. E rândul obiceiului ${q(seed.name)}: ${seed.line.charAt(0).toLocaleLowerCase('ro')}${seed.line.slice(1)}`, act: { label: 'Îl adaug', code: `seed:${seed.id}` } });
  return out.filter((n) => !quiet(n.id, today, s));
}

export interface ShiftShare { id: string; name: string; done: number; due: number; days: number; easy: boolean }
/** How the habits went by the shift that stood on the day, over the last eight weeks; free days come last. */
export function byShift(today: DayKey, s: State): ShiftShare[] {
  const out = new Map<string, ShiftShare>();
  if (!s.shiftWork) return [];
  for (let i = 1; i <= 56; i++) {
    const k = add(today, -i);
    if (!s.born || k < s.born) break;
    const shift = shiftOn(k, s), id = shift?.id ?? '', x = out.get(id) ?? { id, name: shift?.name ?? 'Zi liberă', done: 0, due: 0, days: 0, easy: s.easy.includes(id) }, score = dayScore(k, s);
    x.done += score.done; x.due += score.due; x.days++;
    out.set(id, x);
  }
  const order = (id: string) => { const at = s.shiftTypes.findIndex((t) => t.id === id); return at < 0 ? 99 : at; };
  return [...out.values()].filter((x) => x.due > 0).sort((a, b) => order(a.id) - order(b.id));
}

export interface Line { habit: Habit; done: number; due: number; before: number | null }
export interface Report {
  from: DayKey; to: DayKey; lines: Line[]; done: number; due: number; share: number; was: number | null;
  days: { day: DayKey; done: number; due: number }[]; focus: number; focusWas: number; tops: { done: number; set: number };
  wake: { mean: number; spread: number } | null;
  good: string[]; bad: string[]; next: Note[];
}

/** The hours of waking up over some days: the usual one, and how far from it they stray. */
export function waking(days: DayKey[], s: State): { mean: number; spread: number } | null {
  const got = days.flatMap((k) => { const m = s.woke[k]; return m === undefined ? [] : [{ m, off: m - shapeOf(k, s).wake }]; });
  if (got.length < 3) return null;
  return { mean: got.reduce((n, x) => n + x.m, 0) / got.length, spread: got.reduce((n, x) => n + Math.abs(x.off), 0) / got.length };
}

export function report(week: DayKey, today: DayKey, s: State): Report {
  const from = monday(week), to = add(from, 6), days = weekFrom(from), prevFrom = add(from, -7), prevTo = add(from, -1);
  const lines = s.habits.filter((h) => h.since <= to && (!h.until || h.until >= from)).map((habit): Line => {
    const now = rate(habit, from, to, today, s), old = rate(habit, prevFrom, prevTo, today, s);
    return { habit, ...now, before: old.due >= 3 || (habit.rhythm.type === 'week' && old.due) ? old.done / old.due : null };
  }).filter((l) => l.due > 0);
  const done = lines.reduce((n, l) => n + l.done, 0), due = lines.reduce((n, l) => n + l.due, 0), share = due ? done / due : 0;
  const old = s.habits.map((h) => rate(h, prevFrom, prevTo, today, s)), oldDue = old.reduce((n, x) => n + x.due, 0), was = s.born && s.born < from && oldDue ? old.reduce((n, x) => n + x.done, 0) / oldDue : null;
  const each = days.filter((k) => k <= today && (!s.born || k >= s.born)).map((day) => ({ day, ...dayScore(day, s) }));
  // a week still going on is set against the same days of the one before
  const focus = days.reduce((n, k) => n + minutesOn(k, s), 0), focusWas = weekFrom(prevFrom).reduce((n, k) => n + (add(k, 7) <= today ? minutesOn(k, s) : 0), 0);
  const chosen = days.flatMap((k) => (s.tops[k] ?? []).flatMap((id) => { const i = s.items.find((x) => x.id === id); return i ? [i.repeat ? i.over[k]?.done === true : i.done] : []; })), tops = { done: chosen.filter(Boolean).length, set: chosen.length };
  const wake = waking(days, s), good: string[] = [], bad: string[] = [], next: Note[] = [];

  const best = [...lines].sort((a, b) => b.done / b.due - a.done / a.due || b.due - a.due)[0], worst = [...lines].filter((l) => l.due >= 2).sort((a, b) => a.done / a.due - b.done / b.due || b.due - a.due)[0];
  if (due) (share >= 0.6 ? good : bad).push(`Ai ținut ${num(done)} din ${count(due, 'bifă', 'bife')}, adică ${Math.round(share * 100)}%.`);
  if (was !== null) { const d = Math.round((share - was) * 100); if (d >= 5) good.push(`E cu ${count(d, 'punct', 'puncte')} peste săptămâna dinainte.`); else if (d <= -5) bad.push(`E cu ${count(-d, 'punct', 'puncte')} sub săptămâna dinainte.`); }
  if (best && best.done === best.due && best.due >= 3) good.push(`${q(best.habit.name)} a ieșit de fiecare dată.`);
  if (focus) { const d = focus - focusWas; (d >= 0 || !focusWas ? good : bad).push(`${upper(span(focus))} de concentrare${focusWas ? (d >= 10 ? `, cu ${span(d)} mai mult decât înainte` : d <= -10 ? `, cu ${span(-d)} mai puțin decât înainte` : ', cam cât săptămâna dinainte') : ''}.`); }
  if (tops.set) (tops.done / tops.set >= 0.6 ? good : bad).push(`Din lucrurile alese ca importante, ai terminat ${tops.done} din ${tops.set}.`);
  if (wake) (wake.spread <= 30 ? good : bad).push(s.shiftWork ? `Te-ai trezit, în medie, la ${count(Math.round(wake.spread), 'minut', 'minute')} de ora calculată din tură.` : `Te-ai trezit pe la ${clock(wake.mean)}, cu o abatere medie de ${count(Math.round(wake.spread), 'minut', 'minute')} față de plan.`);
  if (worst && worst.done / worst.due < 0.6) bad.push(`${q(worst.habit.name)} a ieșit de ${worst.done === 0 ? '0 ori' : worst.done === 1 ? 'o singură dată' : `${worst.done} ori`} din ${worst.due}.`);
  const weak = each.filter((d) => d.due >= 3 && d.day !== today).sort((a, b) => a.done / a.due - b.done / b.due)[0];
  if (weak && share - weak.done / weak.due >= 0.2) bad.push(`Cea mai grea zi a fost ${DAYS[days.indexOf(weak.day)] ?? ''}: ${weak.done} din ${weak.due}.`);
  const stuck = s.items.filter((i) => !i.done && !i.repeat && i.moved >= 3).sort((a, b) => b.moved - a.moved)[0];
  if (stuck) { bad.push(`${q(stuck.name)} a fost mutat de ${stuck.moved} ori.`); next.push({ id: `stuck:${stuck.id}:${stuck.moved}`, tone: 'plain', text: `${q(stuck.name)}: împarte-l într-un prim pas de zece minute sau scoate-l din listă.`, act: { label: 'Îl deschid', code: `item:${stuck.id}` } }); }

  for (const h of s.habits) {
    if (!alive(h, today) || isPaused(h, today)) continue;
    const t = tune(h, today, s);
    if (t) { next.push({ id: `${t.up ? 'up' : 'down'}:${h.id}:${t.goal}`, tone: t.up ? 'good' : 'plain', text: t.up ? `${q(h.name)} iese aproape zilnic: urcă ținta la ${amount(t.goal, h)}.` : `${q(h.name)} iese rar: coboară ținta la ${amount(t.goal, h)}.`, act: { label: t.up ? 'Urc ținta' : 'Cobor ținta', code: `goal:${h.id}:${t.goal}` } }); continue; }
    const at = usualHour(h, today, s), planned = hourOf(h, shapeOf(today, s)), off = at === null ? 0 : Math.abs(at - planned);
    if (at !== null && off >= 120 && !s.shiftWork && h.ahead === null && h.moment !== 'wake' && h.moment !== 'bed' && h.kind !== 'count') next.push({ id: `hour:${h.id}:${at}`, tone: 'plain', text: `${q(h.name)} îl bifezi de obicei pe la ${clock(at)}, nu la ${clock(planned)}. Mută-l acolo.`, act: { label: `Mut la ${clock(at)}`, code: `hour:${h.id}:${at}` } });
    else { const last = lately(h, today, 14, s); if (last.length >= 14 && last.filter((x) => kept(x.look)).length <= 3) next.push({ id: `rest:${h.id}:${from}`, tone: 'plain', text: `${q(h.name)} nu s-a prins în două săptămâni. Pune-l pe pauză și păstrează locul pentru altul.`, act: { label: 'Îl pun pe pauză', code: `pause:${h.id}` } }); }
  }
  const shifts = byShift(today, s).filter((x) => x.days >= 4), hard = shifts.filter((x) => x.id && !x.easy).sort((a, b) => a.done / a.due - b.done / b.due)[0], top = Math.max(0, ...shifts.map((x) => x.done / x.due));
  if (hard && top - hard.done / hard.due >= 0.2) next.unshift({ id: `easy:${hard.id}:${from}`, tone: 'plain', text: `În zilele cu ${hard.name.toLocaleLowerCase('ro')} ții ${Math.round((hard.done / hard.due) * 100)}%, față de ${Math.round(top * 100)}% în cele mai bune. Acolo îți poate ajunge varianta scurtă.`, act: { label: 'Cer doar varianta scurtă', code: `easy:${hard.id}` } });
  const line = seedOf(nextInLine(today, s)), seed = line && told(line, s.shiftWork);
  if (seed) next.push({ id: `next:${seed.id}`, tone: 'good', text: `E loc pentru încă un obicei: ${q(seed.name)}. ${seed.line}`, act: { label: 'Îl adaug', code: `seed:${seed.id}` } });
  return { from, to, lines, done, due, share, was, days: each, focus, focusWas, tops, wake, good: good.slice(0, 4), bad: bad.slice(0, 3), next: next.filter((n) => !quiet(n.id, today, s)).slice(0, 3) };
}

/** The hour at which a habit really gets ticked, to the quarter; null without at least six marks close to each other. */
function usualHour(h: Habit, today: DayKey, s: State): number | null {
  const at: number[] = [];
  for (let i = 1; i <= 21; i++) { const k = add(today, -i), m = s.log[k]?.[h.id]; if (m?.at !== undefined && kept(look(h, k, s))) at.push(m.at); }
  if (at.length < 6) return null;
  at.sort((a, b) => a - b);
  const mid = at[Math.floor(at.length / 2)] ?? 0;
  return at.filter((x) => Math.abs(x - mid) <= 75).length >= at.length * 0.6 ? (Math.round(mid / 15) * 15) % DAY : null;
}
