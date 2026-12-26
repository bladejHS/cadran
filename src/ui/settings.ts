/* Settings: the lacquer, sleep, shifts, the way out for the data, and where the facts come from. */
import { DIALS, LACQUERS, type Dial } from '../dial/themes.ts';
import { CATALOGUE } from '../logic/catalogue.ts';
import { calendar } from '../logic/ics.ts';
import { CITIES } from '../logic/sky.ts';
import { FIXED, fresh, LONG, newId, nights, parse, THREE, written } from '../logic/store.ts';
import { clamp, clock, count, DAY, span } from '../logic/time.ts';
import type { ShiftType } from '../logic/types.ts';
import { spotOf } from '../dial/stage.ts';
import { act, adopt, minute, state, today, toast } from './core.ts';
import { esc, haptic } from './dom.ts';
import { drop } from './focus.ts';
import { chip, field, ICON, toggle } from './parts.ts';
import { closeSheet, openSheet } from './sheet.ts';
import { shiftTone } from './month.ts';

/** A small dial for the choice of the lacquer. */
export const swatch = (d: Dial, on: boolean) => { const l = LACQUERS[d]; return `<button class="lacquer${on ? ' on' : ''}" aria-pressed="${on}" data-act="lacquer" data-to="${d}" style="--l1:${l.mid};--l2:${l.deep};--l3:${l.hi};--l4:${l.hand};--l5:${l.accent};--l6:${l.ink}"><i><b></b></i><span>${l.name}</span></button>`; };
/** `long`: it sets how long something lasts, and not an hour. */
export const stepper = (what: string, said: string, value: string, label: string, long = false) => `<div class="stepper"><button class="round" data-act="${what}" data-by="-15" aria-label="${label}: mai ${long ? 'puțin' : 'devreme'}">${ICON.minus}</button><label><b>${value}</b><span>${said}</span></label><button class="round" data-act="${what}" data-by="15" aria-label="${label}: mai ${long ? 'mult' : 'târziu'}">${ICON.plus}</button></div>`;

export function shiftRows(): string {
  return `<ul class="types">${state.shiftTypes.map((t) => `<li data-key="y:${t.id}"><small class="badge ${shiftTone(t)}">${esc(t.short)}</small><input type="text" maxlength="30" data-change="y-name" data-id="${t.id}" value="${esc(t.name)}" aria-label="Numele turei"><label class="chip">${clock(t.from)}<input type="time" data-change="y-from" data-id="${t.id}" value="${clock(t.from)}" aria-label="Începe la"></label><label class="chip">${clock(t.to)}<input type="time" data-change="y-to" data-id="${t.id}" value="${clock(t.to)}" aria-label="Se termină la"></label></li>`).join('')}</ul>`;
}
const SAME = (a: ShiftType[], b: ShiftType[]) => a.length === b.length && a.every((t, i) => t.id === b[i]?.id);
const PRESETS: Record<string, ShiftType[]> = { three: THREE, long: LONG, fixed: FIXED };
export const isPreset = (name: string) => SAME(state.shiftTypes, PRESETS[name] ?? []);
const presets = () => `<div class="chips">${chip('Trei schimburi', isPreset('three'), 'data-act="types" data-to="three"')}${chip('Ture de 12 ore', isPreset('long'), 'data-act="types" data-to="long"')}${chip('Program fix', isPreset('fixed'), 'data-act="types" data-to="fixed"')}</div>`;

export function settingsHtml(safeTop: number, build: string): string {
  const spot = spotOf('plan', safeTop), easy = state.shiftTypes.filter((t) => state.easy.includes(t.id));
  const sources = CATALOGUE.filter((s) => s.link && (state.shiftWork || s.id !== 'pui')).map((s) => `<li><b>${esc(s.name)}.</b> <a class="source" href="${s.link}" target="_blank" rel="noopener">${esc(s.source)}</a></li>`).join('');
  return `<section class="stage" style="height:${(spot.height - 96 + 62).toFixed(0)}px"><header class="top"><h1>Setări</h1><a class="round" href="#/azi" aria-label="Înapoi la azi">${ICON.close}</a></header></section>
<section class="block tight"><header><h2>Cadranul</h2></header><div class="lacquers">${DIALS.map((d) => swatch(d, state.dial === d)).join('')}</div>
${field('Filmul de deschidere', `<div class="chips">${chip('O dată pe zi', state.opening === 'daily', 'data-act="opening" data-to="daily"')}${chip('De fiecare dată', state.opening === 'always', 'data-act="opening" data-to="always"')}${chip('Fără', state.opening === 'off', 'data-act="opening" data-to="off"')}<button class="chip" data-act="film">Arată-l acum</button></div>`)}
${field('Soarele de pe cadran răsare la', `<label class="chip on">${esc(CITIES[state.city]?.[0] ?? '')}<select data-change="city" aria-label="Orașul">${CITIES.map(([name], i) => `<option value="${i}"${state.city === i ? ' selected' : ''}>${esc(name)}</option>`).join('')}</select></label>`)}</section>
<section class="block"><header><h2>Somn</h2></header>${stepper('wake-by', 'trezirea în zilele obișnuite', clock(state.wake), 'Trezirea')}${stepper('need-by', 'de somn', span(state.need), 'Somnul', true)}<p class="hint">Ora de culcare iese din acestea două. Adulții au nevoie de cel puțin șapte ore.</p></section>
<section class="block"><header><h2>Ture</h2></header>${toggle('Lucrez în ture', state.shiftWork, 'data-act="shift-work"')}
${state.shiftWork ? `${presets()}${shiftRows()}<div class="acts"><button class="pill" data-act="type-add">Încă o tură</button>${state.shiftTypes.length > 1 ? '<button class="pill" data-act="type-drop">Scoate ultima</button>' : ''}</div>
${stepper('prep-by', 'de la trezire până la începutul turei', span(state.prep), 'Pregătirea', true)}
${field('Zile în care ajunge varianta scurtă', `<div class="chips">${state.shiftTypes.map((t) => chip(t.name, state.easy.includes(t.id), `data-act="easy" data-id="${t.id}"`)).join('')}</div><p class="hint">${easy.length ? `În zilele cu ${esc(easy.map((t) => t.name.toLocaleLowerCase('ro')).join(' și '))}, o bifă înseamnă varianta scurtă, iar seria merge mai departe.` : 'Obiceiurile cer la fel de mult în orice tură.'}</p>`)}
<button class="wide soft" data-act="month">Pune turele în calendar</button>` : '<p class="hint">Pornește și pui turele pe calendar: orele de trezire, de somn și ale obiceiurilor se mută singure după ele.</p>'}</section>
<section class="block"><header><h2>Alarme</h2></header><p class="lead">O aplicație pusă pe ecranul principal nu poate suna singură. Îți dau în schimb un fișier pentru Calendar, cu alarmă la fiecare lucru din următoarele două săptămâni.</p><div class="acts"><button class="pill full" data-act="ics">Doar planul</button><button class="pill" data-act="ics" data-habits="1">Planul și obiceiurile</button></div><p class="hint">Pe iPhone, alege Mail, trimite-ți fișierul și apasă pe el în mesajul primit: de acolo intră în Calendar.</p></section>
<section class="block"><header><h2>Datele tale</h2></header><p class="lead">Stau doar pe telefonul acesta. Fă o copie din când în când, mai ales înainte să ștergi aplicația de pe ecran.</p><div class="acts"><button class="pill full" data-act="export">Fă o copie</button><label class="pill">Pune la loc o copie<input type="file" accept=".json,application/json" data-file="backup" aria-label="Fișierul cu copia"></label></div><div class="acts"><button class="quiet" data-act="wipe">Șterge tot și ia-o de la capăt</button></div></section>
<details class="block fold"><summary><h2>De unde știm</h2>${ICON.down}</summary><p class="lead">Din fiecare lucrare am luat doar ce spune rezumatul ei. Cele mai multe arată că două lucruri merg împreună, nu că unul îl produce pe celălalt.</p><ul class="notes">${sources}<li><b>Cât durează să se formeze un obicei.</b> <a class="source" href="https://pubmed.ncbi.nlm.nih.gov/39685110/" target="_blank" rel="noopener">Singh și colab., Healthcare, 2024</a></li><li><b>Somnul în jurul turei de noapte.</b> <a class="source" href="https://www.cdc.gov/niosh/work-hour-training-for-nurses/longhours/mod9/05.html" target="_blank" rel="noopener">NIOSH, cursul despre munca în ture</a> <a class="source" href="https://www.frontiersin.org/journals/neurology/articles/10.3389/fneur.2023.1270043/full" target="_blank" rel="noopener">Kalkanis și colab., Frontiers in Neurology, 2023</a></li><li><b>O zi ratată nu strică nimic.</b> <a class="source" href="https://bps.org.uk/research-digest/how-form-habit" target="_blank" rel="noopener">Lally și colab., 2010</a></li><li><b>Să legi obiceiul de ceva anume ajută.</b> <a class="source" href="https://informahealthcare.com/doi/full/10.1080/10463283.2024.2334563" target="_blank" rel="noopener">Sheeran și colab., 2024</a></li><li><b>Să-ți urmărești progresul ajută.</b> <a class="source" href="https://eprints.whiterose.ac.uk/id/eprint/87431/" target="_blank" rel="noopener">Harkin și colab., 2016</a></li><li><b>Notița „unde am rămas”.</b> <a class="source" href="https://www.washington.edu/news/2018/01/16/task-interrupted-a-plan-for-returning-helps-you-move-on/" target="_blank" rel="noopener">Leroy și Glomb, 2018</a></li><li><b>Lucrurile durează mai mult decât credem.</b> <a class="source" href="https://en.wikipedia.org/wiki/Planning_fallacy" target="_blank" rel="noopener">Buehler și colab., 1994</a></li></ul></details>
<p class="hint center build">Cadran, versiunea ${esc(build)}</p>`;
}

/** Hands a file to the person: the share sheet on a phone, a download elsewhere. False when it was turned down. */
async function hand(name: string, type: string, text: string): Promise<boolean> {
  const file = new File([text], name, { type });
  try { if (navigator.canShare?.({ files: [file] }) && matchMedia('(pointer: coarse)').matches) { await navigator.share({ files: [file] }); return true; } } catch (e) { if (e instanceof DOMException && e.name === 'AbortError') return false; }
  const link = document.createElement('a'), url = URL.createObjectURL(file);
  link.href = url; link.download = name; document.body.append(link); link.click(); link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30000);
  return true;
}
const isDial = (v: string | undefined): v is Dial => DIALS.some((d) => d === v);
const type = (d: DOMStringMap) => state.shiftTypes.find((t) => t.id === d['id']);
export const settingActs: Record<string, (d: DOMStringMap) => void> = {
  lacquer(d) { const to = d['to']; if (isDial(to)) { haptic(); act(() => { state.dial = to; }); } },
  opening(d) { const to = d['to']; if (to === 'daily' || to === 'always' || to === 'off') act(() => { state.opening = to; }); },
  'wake-by'(d) { haptic(); act(() => { state.wake = clamp(state.wake + Number(d['by']), 180, 840); }); },
  'need-by'(d) { haptic(); act(() => { state.need = clamp(state.need + Number(d['by']), 300, 660); }); },
  'prep-by'(d) { haptic(); act(() => { state.prep = clamp(state.prep + Number(d['by']), 15, 240); }); },
  'shift-work'() { act(() => { state.shiftWork = !state.shiftWork; }); },
  /** The days already painted follow their type; another way of working starts with an empty calendar ahead. */
  types(d) {
    const set = PRESETS[d['to'] ?? ''];
    if (!set || SAME(state.shiftTypes, set)) return;
    haptic();
    act(() => { state.shiftTypes = set.map((t) => ({ ...t })); state.easy = nights(set); }, state.born ? 'Orele turelor sunt schimbate' : undefined);
  },
  'type-add'() { act(() => { state.shiftTypes.push({ id: newId(), name: `Tura ${state.shiftTypes.length + 1}`, short: String(state.shiftTypes.length + 1).slice(-1), from: 480, to: 960 }); }); },
  'type-drop'() { act(() => { state.shiftTypes.pop(); }, 'Tura e scoasă'); },
  easy(d) { const id = d['id'] ?? ''; haptic(); act(() => { state.easy = state.easy.includes(id) ? state.easy.filter((x) => x !== id) : [...state.easy, id]; }); },
  ics(d) { const out = calendar(today(), 14, d['habits'] !== undefined, state, minute()); if (!out.events) { toast('Nu e nimic cu oră în următoarele două săptămâni.'); return; } void hand('cadran.ics', 'text/calendar', out.text); },
  export() { void hand(`cadran-${today()}.json`, 'application/json', written(state)).then((given) => { if (given) act(() => { state.said['copied'] = today(); }, 'Copia e făcută'); }); },
  wipe() { openSheet(() => `<header class="title"><div><h2>Ștergi tot?</h2><p>Dispar ${count(state.habits.length, 'obicei', 'obiceiuri')}, ${count(state.items.length, 'lucru', 'lucruri')} din plan și toate bifele. Fără o copie nu le mai poți aduce înapoi.</p></div></header><button class="wide" data-act="export">Fă întâi o copie</button><div class="acts end"><button class="quiet" data-act="wipe-now">Șterge tot</button></div>`); },
  'wipe-now'() { const dial = state.dial; drop(); closeSheet(); location.hash = '#/azi'; adopt({ ...fresh(), dial }); },
};
export const settingChanges: Record<string, (d: DOMStringMap, value: string) => void> = {
  city(_, v) { const n = Number(v); if (CITIES[n]) act(() => { state.city = n; }); },
  'y-name'(d, v) { const t = type(d); if (t && v.trim()) act(() => { t.name = v.trim().slice(0, 30); }); },
  'y-from'(d, v) { const t = type(d), at = read(v); if (t && at !== null && at !== t.to) act(() => { t.from = at; }); },
  'y-to'(d, v) { const t = type(d), at = read(v); if (t && at !== null && at !== t.from) act(() => { t.to = at; }); },
};
const read = (v: string): number | null => { const [a, b] = v.split(':').map(Number); return a !== undefined && b !== undefined && Number.isFinite(a + b) ? clamp(a * 60 + b, 0, DAY - 1) : null; };
export async function importBackup(file: File): Promise<void> {
  const next = parse(await file.text());
  if (!next) { toast('Fișierul nu e o copie făcută de Cadran.'); return; }
  const before = written(state);
  adopt(next); haptic(true);
  toast(`Copia e pusă la loc: ${count(next.habits.length, 'obicei', 'obiceiuri')}, ${count(next.items.length, 'lucru', 'lucruri')} din plan.`, () => { const old = parse(before); if (old) adopt(old); });
}
