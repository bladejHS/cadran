/* Notes: whatever has to be kept and is neither a thing to do nor a page of the journal. */
import { plain } from './say.ts';
import { newId } from './store.ts';
import type { Area, Note, State } from './types.ts';

export function addNote(text: string, s: State, now: number, area: Area | null = null): Note | null {
  const body = text.trim().slice(0, 6000);
  if (!body) return null;
  const n: Note = { id: newId(now), text: body, pinned: false, area, at: now, edited: now };
  s.notes.push(n);
  return n;
}
/** Emptied, a note goes away. */
export function editNote(n: Note, text: string, s: State, now: number): void {
  const body = text.slice(0, 6000);
  if (!body.trim()) { s.notes = s.notes.filter((x) => x !== n); return; }
  if (body !== n.text) { n.text = body; n.edited = now; }
}
/** Pinned ones first, then the ones touched last; a search keeps those that hold every word, without the diacritics. */
export function sorted(s: State, query = ''): Note[] {
  const words = plain(query).split(/\s+/).filter(Boolean);
  return s.notes.filter((n) => { const t = plain(n.text); return words.every((w) => t.includes(w)); }).sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.edited - a.edited);
}
/** The first line, for a title. */
export const titleOf = (n: Note) => n.text.trim().split('\n')[0]?.slice(0, 80) ?? '';
