/* Notes: written in a moment, found again by any word, pinned on top, turned into a thing to do. */
import { addItem } from '../logic/acts.ts';
import { addNote, editNote, sorted, titleOf } from '../logic/notes.ts';
import { areaOf, USUAL } from '../logic/say.ts';
import { count, keyOf, near, type DayKey } from '../logic/time.ts';
import { AREAS, isArea, type Note } from '../logic/types.ts';
import { act, render, state, today } from './core.ts';
import { esc, haptic } from './dom.ts';
import { chip, head, ICON } from './parts.ts';
import { closeSheet, openSheet } from './sheet.ts';

let query = '';
const when = (ms: number, k: DayKey) => near(keyOf(new Date(ms)), k);
const noteCard = (n: Note, k: DayKey) => `<li data-key="n:${n.id}"><button class="note-card${n.pinned ? ' pinned' : ''}" data-act="note" data-id="${n.id}"${n.area === null ? '' : ` style="--c:var(--a${n.area})"`}>${n.pinned ? `<i class="pin">${ICON.pin}</i>` : ''}<span>${esc(n.text.slice(0, 420))}</span><small>${when(n.edited, k)}</small></button></li>`;
/** The few on the first page. */
export const someNotes = (n: number) => { const k = today(); return sorted(state).slice(0, n).map((x) => `<li data-key="qn:${x.id}"><button data-act="note" data-id="${x.id}">${x.pinned ? `<i class="pin">${ICON.pin}</i>` : ''}<span>${esc(titleOf(x))}</span><small>${when(x.edited, k)}</small></button></li>`).join(''); };

export function notesHtml(): string {
  const k = today(), list = sorted(state, query), all = state.notes.length;
  return `${head('Notițe', all ? count(all, 'notiță', 'notițe') : 'Ce vrei să păstrezi, fără să fie de făcut')}
<section class="panel" data-key="new"><form data-form="note"><textarea name="text" rows="3" maxlength="6000" placeholder="Scrie o notiță" aria-label="O notiță nouă"></textarea><div class="acts"><button class="pill full" type="submit">Păstrează</button></div></form></section>
${all > 3 ? `<label class="search" data-key="search">${ICON.search}<input type="search" data-input="n-find" value="${esc(query)}" placeholder="Caută în notițe" aria-label="Caută în notițe" autocomplete="off"></label>` : ''}
${list.length ? `<ul class="note-grid" data-key="grid">${list.map((n) => noteCard(n, k)).join('')}</ul>` : all ? '<p class="empty" data-key="none">Nicio notiță cu cuvintele acestea.</p>' : ''}`;
}

let opened = '';
export function noteSheet(id: string): void {
  opened = id;
  openSheet(() => {
    const n = state.notes.find((x) => x.id === opened), k = today();
    if (!n) return '<header class="title"><div><h2>Notița nu mai e</h2></div></header>';
    const d = `data-id="${n.id}"`;
    return `<header class="title"><div><h2>Notiță</h2><p>Scrisă ${when(n.at, k)}${n.edited - n.at > 60000 ? `, schimbată ${when(n.edited, k)}` : ''}</p></div></header>
<textarea rows="9" maxlength="6000" data-change="n-text" ${d} aria-label="Notița">${esc(n.text)}</textarea>
<div class="field"><span>Culoarea</span><div class="chips">${chip('Fără', n.area === null, `data-act="n-area" ${d} data-to=""`)}${AREAS.map((a, i) => (isArea(i) ? chip(a, n.area === i, `data-act="n-area" ${d} data-to="${i}"`, i) : '')).join('')}</div></div>
<div class="acts"><button class="pill${n.pinned ? ' on' : ''}" aria-pressed="${n.pinned}" data-act="n-pin" ${d}>${n.pinned ? 'Fixată sus' : 'Fixeaz-o sus'}</button><button class="pill" data-act="n-task" ${d}>Fă din ea un lucru de făcut</button></div>
<button class="wide" data-act="close">Gata</button><div class="acts end"><button class="quiet" data-act="n-drop" ${d}>Șterge notița</button></div>`;
  });
}

const find = (d: DOMStringMap) => state.notes.find((n) => n.id === d['id']);
export const noteActs: Record<string, (d: DOMStringMap) => void> = {
  note(d) { noteSheet(d['id'] ?? ''); },
  'n-pin'(d) { const n = find(d); if (n) { haptic(); act(() => { n.pinned = !n.pinned; }); } },
  'n-area'(d) { const n = find(d), v = Number(d['to']); if (n) act(() => { n.area = d['to'] !== '' && isArea(v) ? v : null; }); },
  'n-drop'(d) { const n = find(d); if (n) { closeSheet(); act(() => { state.notes = state.notes.filter((x) => x !== n); }, 'Notița e ștearsă'); } },
  'n-task'(d) {
    const n = find(d);
    if (!n) return;
    const name = titleOf(n), area = n.area ?? areaOf(name) ?? 0;
    haptic(true); closeSheet();
    act(() => addItem({ name, area, day: null, at: null, long: USUAL[area], repeat: null }, false, state), `${name}: în așteptare, în Plan`);
  },
};
export const noteInputs: Record<string, (value: string) => void> = { 'n-find'(v) { query = v; render(); } };
export const noteChanges: Record<string, (d: DOMStringMap, value: string) => void> = {
  'n-text'(d, v) { const n = find(d); if (n) act(() => editNote(n, v, state, Date.now())); },
};
export const noteForms: Record<string, (form: HTMLFormElement) => void> = {
  note(form) {
    const box = form.querySelector<HTMLInputElement | HTMLTextAreaElement>('[name=text]'), text = box?.value ?? '';
    if (!box || !text.trim()) { box?.focus(); return; }
    box.value = ''; box.blur(); haptic(true);
    act(() => addNote(text, state, Date.now()), 'Notița e păstrată');
  },
};
