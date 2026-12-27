/* More: the other pages, for the phone, where the bar has room for only four. */
import { openGoals } from '../logic/goals.ts';
import { minutesOn } from '../logic/focus.ts';
import { writtenRun } from '../logic/journal.ts';
import { behind, slots } from '../logic/plan.ts';
import { count, span } from '../logic/time.ts';
import { state, today } from './core.ts';
import { head, ICON } from './parts.ts';
import { shownGuides } from './guides.ts';

export function menuHtml(): string {
  const k = today(), open = slots(k, state).filter((x) => !x.done).length, late = behind(k, state).length, goals = openGoals(state).length, run = writtenRun(k, state), mins = minutesOn(k, state);
  const tile = (href: string, icon: string, name: string, line: string, tone: number) => `<li><a class="menu-tile" href="#/${href}" style="--c:var(--a${tone})"><span class="ic">${icon}</span><b>${name}</b><small>${line}</small></a></li>`;
  return `${head('Mai mult')}
<ul class="menu-grid">${[
    tile('sarcini', ICON.tasks, 'Sarcini', late ? `${open} azi, ${late} din urmă` : open ? `${count(open, 'lucru', 'lucruri')} azi` : 'Pe zile sau pe cutii', 0),
    tile('obiective', ICON.goals, 'Obiective', goals ? count(goals, 'activ', 'active') : 'Pași spre ce vrei', 2),
    tile('jurnal', ICON.journal, 'Jurnal', run > 1 ? `${count(run, 'zi', 'zile')} la rând` : state.journal[k] ? 'Scris azi' : 'Cum a fost azi', 4),
    tile('notite', ICON.notes, 'Notițe', state.notes.length ? count(state.notes.length, 'notiță', 'notițe') : 'Ce vrei să păstrezi', 5),
    tile('focus', ICON.focus, 'Focus', mins ? `${span(mins)} azi` : 'Un singur lucru', 3),
    tile('unelte', ICON.tools, 'Unelte', 'WOOP, dacă–atunci, cutii', 1),
    tile('ghiduri', ICON.guides, 'Ghiduri', `${shownGuides().length} drumuri pe trepte`, 2),
    tile('bilant', ICON.review, 'Bilanț', 'Săptămâna privită înapoi', 1),
    tile('setari', ICON.gear, 'Setări', 'Tema, pozele, somnul, turele', 6),
  ].join('')}</ul>`;
}
