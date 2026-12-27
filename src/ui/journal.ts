/* The journal: how the day was, the question of the day, a page to write, and the days before it. What is written is
   kept with every letter, without a redraw that would get in the way of the writing. */
import { ENERGY, meanMood, MOODS, moods, pages, promptOf, write, writtenRun, WRITTEN } from '../logic/journal.ts';
import { count, isKey, longDate, near, shortDate, upper, type DayKey } from '../logic/time.ts';
import { act, minute, render, save, state, today } from './core.ts';
import { esc, haptic } from './dom.ts';
import { face, head, ICON } from './parts.ts';
import { openSheet } from './sheet.ts';

export function moodRow(k: DayKey, mood: number | null): string {
  return `<div class="moods" role="radiogroup" aria-label="Cum a fost ziua">${MOODS.map((name, i) => { const n = i + 1, on = mood === n; return `<button class="mood m${n}${on ? ' on' : ''}" role="radio" aria-checked="${on}" aria-label="${name}" data-act="j-mood" data-day="${k}" data-to="${n}">${face(n)}<small>${name}</small></button>`; }).join('')}</div>`;
}
const writes = () => state.habits.some((h) => h.seed === 'scris' && !h.until);
function lengthText(k: DayKey): string {
  const len = state.journal[k]?.text.trim().length ?? 0;
  if (!len) return 'Se păstrează pe măsură ce scrii.';
  return `${count(len, 'semn', 'semne')}${writes() && len < WRITTEN ? `; de la ${WRITTEN} se bifează singur obiceiul de scris` : ''}.`;
}
function entryHtml(k: DayKey, rows: number): string {
  const e = state.journal[k];
  return `${moodRow(k, e?.mood ?? null)}
<div class="field"><span>Energia${e?.energy ? `: ${(ENERGY[e.energy - 1] ?? '').toLowerCase()}` : ''}</span><div class="energy" role="radiogroup" aria-label="Energia">${ENERGY.map((name, i) => `<button class="${e?.energy && e.energy > i ? 'lit' : ''}" role="radio" aria-checked="${e?.energy === i + 1}" aria-label="${name}" data-act="j-energy" data-day="${k}" data-to="${i + 1}" style="--h:${(i + 1) / ENERGY.length}"><i></i></button>`).join('')}</div></div>
<p class="prompt">${ICON.bulb}<span>${esc(promptOf(k))}</span></p>
<textarea class="page" rows="${rows}" maxlength="6000" data-input="j-text" data-change="j-text" data-day="${k}" placeholder="Scrie cum îți vine. Nimeni altcineva nu citește." aria-label="Pagina de jurnal">${esc(e?.text ?? '')}</textarea>
<p class="hint" id="j-len-${k}">${lengthText(k)}</p>`;
}
const dayTitle = (d: DayKey, k: DayKey) => upper(near(d, k) === shortDate(d) ? longDate(d) : near(d, k));

export function journalHtml(): string {
  const k = today(), run = writtenRun(k, state), mean = meanMood(k, 7, state), list = pages(state).filter(([d]) => d !== k).slice(0, 40), line = moods(k, 30, state), said = line.filter((x) => x.mood !== null).length;
  const sub = [run > 1 ? `${count(run, 'zi', 'zile')} la rând` : '', mean !== null ? `starea săptămânii: ${(MOODS[Math.round(mean) - 1] ?? '').toLocaleLowerCase('ro')}` : ''].filter(Boolean).join(', ');
  return `${head('Jurnal', sub || 'Cum a fost azi, în câteva rânduri')}
<section class="panel" data-key="today"><header class="ph"><h2>${upper(longDate(k))}</h2></header>${entryHtml(k, 9)}</section>
${said >= 2 ? `<section class="panel" data-key="moods"><header class="ph"><h2>Ultimele 30 de zile</h2></header><div class="moodline" role="img" aria-label="${esc(`Starea în ${count(said, 'zi', 'zile')} din ultimele 30`)}">${line.map((x) => `<i class="${x.mood ? `m${x.mood}` : 'off'}" style="--v:${x.mood ? (x.mood / 5).toFixed(2) : 0}"></i>`).join('')}</div><p class="under"><span>acum 30 de zile</span><span>azi</span></p></section>` : ''}
${list.length ? `<section class="panel" data-key="past"><header class="ph"><h2>Paginile de dinainte</h2></header><ul class="entries">${list.map(([d, e]) => `<li data-key="e:${d}"><button data-act="j-open" data-day="${d}"><i class="m${e.mood ?? 0}">${e.mood ? face(e.mood) : ICON.journal}</i><span><b>${dayTitle(d, k)}</b><small>${esc(e.text.trim().slice(0, 160) || (e.mood ? MOODS[e.mood - 1] ?? '' : ''))}</small></span></button></li>`).join('')}</ul></section>` : ''}
<button class="panel link-card" data-act="guide" data-id="liniste" data-key="guide"><span class="ic">${ICON.guides}</span><span><b>Liniștea minții</b><small>Respirație, meditație, scris și recunoștință, adăugate una câte una.</small></span>${ICON.right}</button>`;
}

export function entrySheet(k: DayKey): void {
  openSheet(() => `<header class="title"><div><h2>${dayTitle(k, today())}</h2></div></header>${entryHtml(k, 8)}<button class="wide" data-act="close">Gata</button>`);
}

const dayOf = (d: DOMStringMap): DayKey => (isKey(d['day']) ? d['day'] : today());
const clockOf = (k: DayKey) => (k === today() ? minute() : undefined);
export const journalActs: Record<string, (d: DOMStringMap) => void> = {
  'j-mood'(d) { const k = dayOf(d), n = Number(d['to']); haptic(); act(() => write(k, { mood: state.journal[k]?.mood === n ? null : n }, state, Date.now(), clockOf(k))); },
  'j-energy'(d) { const k = dayOf(d), n = Number(d['to']); haptic(); act(() => write(k, { energy: state.journal[k]?.energy === n ? null : n }, state, Date.now(), clockOf(k))); },
  'j-open'(d) { entrySheet(dayOf(d)); },
};
export const journalInputs: Record<string, (value: string, d: DOMStringMap) => void> = {
  'j-text'(v, d) {
    const k = dayOf(d), was = state.journal[k]?.text.trim().length ?? 0;
    write(k, { text: v }, state, Date.now(), clockOf(k));
    save();
    const said = document.getElementById(`j-len-${k}`);
    if (said) said.textContent = lengthText(k);
    // the tick that comes with enough lines shows at once
    if (writes() && was < WRITTEN && v.trim().length >= WRITTEN) { haptic(true); render(); }
  },
};
export const journalChanges: Record<string, (d: DOMStringMap, value: string) => void> = {
  'j-text'(d, v) { const k = dayOf(d); act(() => write(k, { text: v }, state, Date.now(), clockOf(k))); },
};
