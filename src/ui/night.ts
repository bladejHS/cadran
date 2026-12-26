/* The end of the day: the night ahead, what is left, the three of tomorrow, one good thing. */
import { closeDay, moveTo } from '../logic/acts.ts';
import { chores, dayScore, kept } from '../logic/habits.ts';
import { slots, topsOf, waiting } from '../logic/plan.ts';
import { shapeOf } from '../logic/rhythm.ts';
import { reaches } from '../logic/rota.ts';
import { moon, moonName } from '../logic/sky.ts';
import { add, clamp, clock, count, DAY, near, span, upper, type DayKey } from '../logic/time.ts';
import { act, minute, state, today } from './core.ts';
import { esc, haptic } from './dom.ts';
import { badge } from './month.ts';
import { enamel, ICON } from './parts.ts';
import { openSheet } from './sheet.ts';
import { choreRow } from './today.ts';

let good = '', all = false;

/** What the night looks like, from the shift of today and of tomorrow. */
function nightLine(k: DayKey): string {
  const d = shapeOf(k, state), n = shapeOf(add(k, 1), state), sleep = n.wake + DAY - d.bed;
  return `<div class="figures"><div><b>${clock(d.bed)}</b><span>culcare</span></div><div><b>${clock(n.wake)}</b><span>trezire</span></div><div><b>${span(sleep)}</b><span>de somn</span></div></div>
<p class="hint">${n.shift ? `Mâine: ${esc(n.shift.name)}, ${clock(n.shift.from)}–${clock(n.shift.to)}. ` : state.shiftWork ? (reaches(add(k, 1), state) ? 'Mâine ești liber. ' : 'Pentru mâine nu e pusă nicio tură. ') : ''}${d.night ? (n.night ? 'Somnul începe după tură. ' : 'E ultima noapte: dimineața dormi ceva mai puțin, ca seara să adormi la timp. ') : ''}Pe cer e ${moonName(moon(k))}.</p>`;
}
/** The sleep after each of the coming days, on a line from six in the evening to six the next evening: with shifts it slides. */
function sleeps(k: DayKey): string {
  if (!state.shiftWork) return '';
  const FROM = 1080, share = (m: number) => clamp((m - FROM) / DAY, 0, 1).toFixed(3);
  const rows = Array.from({ length: 7 }, (_, i) => add(k, i)).map((d) => {
    const from = shapeOf(d, state).bed, to = shapeOf(add(d, 1), state).wake + DAY, long = to - from;
    return `<li data-key="z:${d}">${badge(d)}<div><b>${upper(near(d, k))}</b><small>${clock(from)}–${clock(to)}</small></div><i style="--from:${share(from)};--to:${share(to)}"></i><small class="${long < 420 ? 'short' : ''}">${span(long).replace(' min', '')}</small></li>`;
  }).join('');
  return `<section class="part"><h3>Somnul după fiecare zi</h3><p class="axis" aria-hidden="true"><span>18</span><span>24</span><span>06</span><span>12</span><span>18</span></p><ul class="beds">${rows}</ul></section>`;
}
/** Only near a night shift, when there is something to do about it. */
function nightTips(k: DayKey): string {
  if (![-1, 0, 1, 2].some((i) => shapeOf(add(k, i), state).night)) return '';
  return `<details class="part fold" data-key="tips"><summary><h3>Cum dormi ziua, după noapte</h3>${ICON.down}</summary><ul class="notes"><li>Camera cât mai întunecată, răcoroasă și liniștită, cu telefonul pe mut.</li><li>Cafea la începutul turei, nu în a doua jumătate.</li><li>Înainte de prima noapte, un pui de somn de o oră și jumătate te ține mai vioi spre dimineață.</li><li>Ochelarii de soare pe drumul spre casă te ajută să adormi, dar numai dacă nu conduci tu: la volan, lumina te ține treaz.</li><li>După ultima noapte dormi ceva mai puțin, ca seara să adormi la timp.</li></ul>
<p class="hint">Din <a class="source" href="https://www.cdc.gov/niosh/work-hour-training-for-nurses/longhours/mod9/05.html" target="_blank" rel="noopener">cursul NIOSH despre munca în ture</a> și <a class="source" href="https://www.frontiersin.org/journals/neurology/articles/10.3389/fneur.2023.1270043/full" target="_blank" rel="noopener">Kalkanis și colab., 2023</a>. Pentru ture care se schimbă repede sunt puține studii: păstrează ce merge la tine.</p></details>`;
}
function nightHtml(k: DayKey): string {
  const d = shapeOf(k, state), m = minute(), done = state.closed[k], tomorrow = add(k, 1), early = m < d.bed - 240 && !all, score = dayScore(k, state);
  if (done) return `<header class="title"><div><h2>Ziua e închisă</h2><p>${done.done} din ${done.due} obiceiuri${score.done > done.done ? `, acum ${score.done}` : ''}.</p></div></header>${nightLine(k)}${done.good ? `<blockquote>${esc(done.good).replace(/\n/g, '<br>')}</blockquote>` : ''}<button class="wide" data-act="close">Noapte bună</button><div class="acts end"><button class="quiet" data-act="reopen">Schimb ceva</button></div>${sleeps(k)}${nightTips(k)}`;
  if (early) return `<header class="title"><div><h2>Noaptea care vine</h2></div></header>${nightLine(k)}<button class="wide soft" data-act="night-all">Închide ziua de pe acum</button>${sleeps(k)}${nightTips(k)}`;
  const left = chores(k, state).filter((c) => !kept(c.look) && c.look !== 'skip' && c.habit.seed !== 'inchide' && (!c.week || c.week.must)), things = slots(k, state).filter((x) => !x.done), three = topsOf(tomorrow, state), room = [...slots(tomorrow, state).filter((x) => x.top < 0 && !x.done).map((x) => x.item), ...waiting(state)].slice(0, 6), needs = !state.habits.some((h) => h.seed === 'bine' && !h.until);
  return `<header class="title"><div><h2>Închide ziua</h2><p>${score.due ? `${score.done} din ${count(score.due, 'obicei', 'obiceiuri')}.` : ''} Două minute și poți lăsa ziua în pace.</p></div></header>
${left.length ? `<section class="part"><h3>Mai bifezi ceva?</h3><ul class="rows">${left.map((c) => choreRow(c, k)).join('')}</ul></section>` : ''}
${things.length ? `<section class="part"><h3>Ce a rămas</h3><ul class="rows">${things.map((x) => `<li class="row tall" data-key="n:${x.key}"><div class="line"><span><b>${esc(x.item.name)}</b><small>${x.item.repeat ? 'se repetă, revine singur' : x.item.moved ? `mutat de ${x.item.moved === 1 ? 'o dată' : `${x.item.moved} ori`}` : span(x.long)}</small>${x.item.repeat ? '' : `<span class="chips"><button class="chip" data-act="i-day" data-id="${x.item.id}" data-day="${k}" data-to="${tomorrow}">Mâine</button><button class="chip" data-act="i-day" data-id="${x.item.id}" data-day="${k}" data-to="">Fără zi</button><button class="chip" data-act="i-remove" data-whole="1" data-stay="1" data-id="${x.item.id}" data-day="${k}">Scoate-l</button></span>`}</span></div>${enamel(false, x.item.area, x.item.name, `data-act="done" data-id="${x.item.id}" data-day="${k}"`)}</li>`).join('')}</ul>${things.filter((x) => !x.item.repeat).length > 1 ? '<button class="wide soft" data-act="night-move">Le mut pe toate mâine</button>' : ''}</section>` : ''}
<section class="part"><h3>Ce contează mâine</h3><ul class="three">${[0, 1, 2].map((i) => { const x = three[i]; return x ? `<li class="on" data-key="3:${x.item.id}"><i>${i + 1}</i><span>${esc(x.item.name)}</span><button class="round" data-act="pick" data-id="${x.item.id}" data-day="${tomorrow}" aria-label="Scoate ${esc(x.item.name)}">${ICON.close}</button></li>` : `<li data-key="3:${i}"><i>${i + 1}</i><span>${i === three.length ? 'Alege de mai jos sau scrie' : ''}</span></li>`; }).join('')}</ul>
${three.length < 3 ? `${room.length ? `<div class="chips">${room.map((i) => `<button class="chip" data-act="pick" data-id="${i.id}" data-day="${tomorrow}">${esc(i.name)}</button>`).join('')}</div>` : ''}<form class="inline" data-form="top" data-day="${tomorrow}"><input type="text" name="name" maxlength="120" enterkeyhint="done" autocomplete="off" placeholder="Scrie un lucru pentru mâine" aria-label="Un lucru pentru mâine"><button class="pill" type="submit">Pune</button></form>` : ''}</section>
<section class="part"><h3>${needs ? 'Un lucru bun de azi' : 'Trei lucruri bune de azi'}</h3><textarea rows="${needs ? 2 : 3}" maxlength="400" data-input="good" placeholder="${needs ? 'Dacă vrei, într-un rând' : 'Câte unul pe rând'}" aria-label="Ce a fost bun azi">${esc(good)}</textarea></section>
${nightLine(k)}
<button class="wide" data-act="close-day">Închide ziua</button>`;
}
export function nightSheet(): void {
  const k = today();
  good = state.closed[k]?.good ?? ''; all = false;
  openSheet(() => nightHtml(today()));
}
export const nightActs: Record<string, (d: DOMStringMap) => void> = {
  night: nightSheet,
  'night-all'() { all = true; act(() => {}); },
  'night-move'() { const k = today(), to = add(k, 1); haptic(true); act(() => { for (const x of slots(k, state)) if (!x.done && !x.item.repeat) moveTo(x.item, k, to, state); }, `Sunt pe lista de ${near(to, k)}`); },
  'close-day'() { const k = today(); haptic(true); act(() => closeDay(k, good, state, Date.now(), minute())); },
  reopen() { act(() => { good = state.closed[today()]?.good ?? ''; all = true; delete state.closed[today()]; }); },
};
export const nightInputs: Record<string, (value: string) => void> = { good(v) { good = v; } };
