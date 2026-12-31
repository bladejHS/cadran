/* Settings: the theme, the photos, sleep, shifts, the way out for the data, and where the facts come from. */
import { CATALOGUE } from '../logic/catalogue.ts';
import { TEMPLATES } from '../logic/goalbook.ts';
import { GUIDES } from '../logic/guides.ts';
import { calendar } from '../logic/ics.ts';
import { MATRIX_SOURCE } from '../logic/matrix.ts';
import { CITIES } from '../logic/sky.ts';
import { FIXED, fresh, LONG, newId, nights, parse, THREE, written } from '../logic/store.ts';
import { isTheme, LACQUERS, THEMES, type Theme } from '../logic/themes.ts';
import { clamp, clock, count, DAY, span } from '../logic/time.ts';
import type { ShiftType } from '../logic/types.ts';
import { act, adopt, minute, render, state, today, toast } from './core.ts';
import { esc, haptic } from './dom.ts';
import { drop } from './focus.ts';
import { chip, field, head, ICON, toggle } from './parts.ts';
import { dropPhoto, photo } from './photos.ts';
import { closeSheet, openSheet } from './sheet.ts';
import { clearRemote, feedUrl, lastSent, newKey, sendNow } from './calsync.ts';
import { shiftTone } from './month.ts';

/** A small page in the colours of a theme. */
export const swatch = (t: Theme, on: boolean) => { const l = LACQUERS[t]; return `<button class="swatch${on ? ' on' : ''}" aria-pressed="${on}" data-act="lacquer" data-to="${t}" style="--s-page:${l.page};--s-panel:${l.mid};--s-hi:${l.hi};--s-ink:${l.ink};--s-accent:${l.accent};--s-a:${l.areas[1]};--s-b:${l.areas[0]}"><i><b></b><b></b><b></b></i><span>${l.name}</span></button>`; };
const frame = (f: 'cover' | 'card', title: string, line: string) => {
  const has = photo(f) !== null;
  return `<li class="frame f-${f}" data-key="f:${f}"><span class="thumb" aria-hidden="true"></span><span><b>${title}</b><small>${line}</small><span class="acts"><label class="pill">${has ? 'Alta' : 'Alege o poză'}<input type="file" accept="image/*" data-file="photo-${f}" aria-label="${title}"></label>${has ? `<button class="quiet" data-act="photo-drop" data-frame="${f}">Scoate-o</button>` : ''}</span></span></li>`;
};
/** `long`: it sets how long something lasts, and not an hour. */
export const stepper = (what: string, said: string, value: string, label: string, long = false) => `<div class="stepper"><button class="round" data-act="${what}" data-by="-15" aria-label="${label}: mai ${long ? 'puțin' : 'devreme'}">${ICON.minus}</button><label><b>${value}</b><span>${said}</span></label><button class="round" data-act="${what}" data-by="15" aria-label="${label}: mai ${long ? 'mult' : 'târziu'}">${ICON.plus}</button></div>`;

export function shiftRows(): string {
  return `<ul class="types">${state.shiftTypes.map((t) => `<li data-key="y:${t.id}"><small class="badge ${shiftTone(t)}">${esc(t.short)}</small><input type="text" maxlength="30" data-change="y-name" data-id="${t.id}" value="${esc(t.name)}" aria-label="Numele turei"><label class="chip">${clock(t.from)}<input type="time" data-change="y-from" data-id="${t.id}" value="${clock(t.from)}" aria-label="Începe la"></label><label class="chip">${clock(t.to)}<input type="time" data-change="y-to" data-id="${t.id}" value="${clock(t.to)}" aria-label="Se termină la"></label></li>`).join('')}</ul>`;
}
const SAME = (a: ShiftType[], b: ShiftType[]) => a.length === b.length && a.every((t, i) => t.id === b[i]?.id);
const PRESETS: Record<string, ShiftType[]> = { three: THREE, long: LONG, fixed: FIXED };
export const isPreset = (name: string) => SAME(state.shiftTypes, PRESETS[name] ?? []);
const presets = () => `<div class="chips">${chip('Trei schimburi', isPreset('three'), 'data-act="types" data-to="three"')}${chip('Ture de 12 ore', isPreset('long'), 'data-act="types" data-to="long"')}${chip('Program fix', isPreset('fixed'), 'data-act="types" data-to="fixed"')}</div>`;

export function settingsHtml(build: string): string {
  const easy = state.shiftTypes.filter((t) => state.easy.includes(t.id)), link = (name: string, href: string) => `<a class="source" href="${href}" target="_blank" rel="noopener">${esc(name)}</a>`;
  const sources = CATALOGUE.filter((s) => s.link && (state.shiftWork || s.id !== 'pui')).map((s) => `<li><b>${esc(s.name)}.</b> ${link(s.source, s.link)}</li>`).join('');
  const goals = TEMPLATES.filter((t) => t.link && (state.shiftWork || !t.duty)).map((t) => `<li><b>${esc(t.name)}.</b> ${link(t.source, t.link)}</li>`).join('');
  const guides = GUIDES.filter((g) => state.shiftWork || !g.duty).map((g) => `<li><b>${esc(g.title)}.</b> ${g.sources.map(([name, href]) => link(name, href)).join(' ')}</li>`).join('');
  return `${head('Setări')}
<section class="panel" data-key="theme"><header class="ph"><h2>Tema</h2></header><div class="swatches">${THEMES.map((t) => swatch(t, state.theme === t)).join('')}</div></section>
<section class="panel" data-key="photos"><header class="ph"><h2>Pozele tale</h2></header><p class="lead">Rămân doar pe telefonul acesta. Nu intră în copia datelor și nu pleacă nicăieri.</p><ul class="frames">${frame('cover', 'Sus, pe prima pagină', 'Deasupra datei, pe pagina Azi. Fără ea, acolo rămâne doar data.')}${frame('card', 'Ideea zilei', 'Fundalul cardului cu ideea zilei.')}</ul></section>
<section class="panel" data-key="city">${field('Răsăritul și apusul, pentru orașul', `<label class="chip on">${esc(CITIES[state.city]?.[0] ?? '')}<select data-change="city" aria-label="Orașul">${CITIES.map(([name], i) => `<option value="${i}"${state.city === i ? ' selected' : ''}>${esc(name)}</option>`).join('')}</select></label>`)}</section>
<section class="panel" data-key="sleep"><header class="ph"><h2>Somn</h2></header>${stepper('wake-by', 'trezirea în zilele obișnuite', clock(state.wake), 'Trezirea')}${stepper('need-by', 'de somn', span(state.need), 'Somnul', true)}<p class="hint">Ora de culcare iese din acestea două. Adulții au nevoie de cel puțin șapte ore.</p></section>
<section class="panel" data-key="shifts"><header class="ph"><h2>Ture</h2></header>${toggle('Lucrez în ture', state.shiftWork, 'data-act="shift-work"')}
${state.shiftWork ? `${presets()}${shiftRows()}<div class="acts"><button class="pill" data-act="type-add">Încă o tură</button>${state.shiftTypes.length > 1 ? '<button class="pill" data-act="type-drop">Scoate ultima</button>' : ''}</div>
${stepper('prep-by', 'de la trezire la tură', span(state.prep), 'Pregătirea', true)}
${field('Zile în care ajunge varianta scurtă', `<div class="chips">${state.shiftTypes.map((t) => chip(t.name, state.easy.includes(t.id), `data-act="easy" data-id="${t.id}"`)).join('')}</div><p class="hint">${easy.length ? `În zilele cu ${esc(easy.map((t) => t.name.toLocaleLowerCase('ro')).join(' și '))}, o bifă înseamnă varianta scurtă, iar seria merge mai departe.` : 'Obiceiurile cer la fel de mult în orice tură.'}</p>`)}
<button class="wide soft" data-act="month">Pune turele în calendar</button>` : '<p class="hint">Pornește și pui turele pe calendar: orele de trezire, de somn și ale obiceiurilor se mută singure după ele.</p>'}</section>
${alarmsPanel()}
<section class="panel" data-key="data"><header class="ph"><h2>Datele tale</h2></header><p class="lead">Stau doar pe telefonul acesta: obiceiuri, plan, obiective, jurnal și notițe. Fă o copie din când în când, mai ales înainte să ștergi aplicația de pe ecran.</p><div class="acts"><button class="pill full" data-act="export">Fă o copie</button><label class="pill">Pune la loc o copie<input type="file" accept=".json,application/json" data-file="backup" aria-label="Fișierul cu copia"></label></div><div class="acts"><button class="quiet" data-act="wipe">Șterge tot și ia-o de la capăt</button></div></section>
<details class="panel fold" data-key="sources"><summary><h2>De unde știm</h2>${ICON.down}</summary><p class="lead">Din fiecare lucrare am luat doar ce spune rezumatul ei. Cele mai multe arată că două lucruri merg împreună, nu că unul îl produce pe celălalt.</p><h3 class="sub">Obiceiurile</h3><ul class="notes">${sources}<li><b>Cât durează să se formeze un obicei.</b> <a class="source" href="https://pubmed.ncbi.nlm.nih.gov/39685110/" target="_blank" rel="noopener">Singh și colab., Healthcare, 2024</a></li><li><b>Somnul în jurul turei de noapte.</b> <a class="source" href="https://www.cdc.gov/niosh/work-hour-training-for-nurses/longhours/mod9/05.html" target="_blank" rel="noopener">NIOSH, cursul despre munca în ture</a> <a class="source" href="https://www.frontiersin.org/journals/neurology/articles/10.3389/fneur.2023.1270043/full" target="_blank" rel="noopener">Kalkanis și colab., Frontiers in Neurology, 2023</a></li><li><b>O zi ratată nu strică nimic.</b> <a class="source" href="https://bps.org.uk/research-digest/how-form-habit" target="_blank" rel="noopener">Lally și colab., 2010</a></li><li><b>Să legi obiceiul de ceva anume ajută.</b> <a class="source" href="https://informahealthcare.com/doi/full/10.1080/10463283.2024.2334563" target="_blank" rel="noopener">Sheeran și colab., 2024</a></li><li><b>Să-ți urmărești progresul ajută.</b> <a class="source" href="https://eprints.whiterose.ac.uk/id/eprint/87431/" target="_blank" rel="noopener">Harkin și colab., 2016</a></li><li><b>Notița „unde am rămas”.</b> <a class="source" href="https://www.washington.edu/news/2018/01/16/task-interrupted-a-plan-for-returning-helps-you-move-on/" target="_blank" rel="noopener">Leroy și Glomb, 2018</a></li><li><b>Lucrurile durează mai mult decât credem.</b> ${link('Buehler și colab., 1994', 'https://doi.org/10.1037/0022-3514.67.3.366')}</li><li><b>Matricea urgent și important.</b> ${link(...MATRIX_SOURCE)}</li><li><b>Planul dacă–atunci.</b> ${link('Gollwitzer și Sheeran, 2006', 'https://doi.org/10.1016/S0065-2601(06)38002-1')}</li><li><b>WOOP: dorință, rezultat, obstacol, plan.</b> ${link('Oettingen și colab., 2015', 'https://doi.org/10.1002/ejsp.2090')}</li><li><b>Golește-ți mintea pe hârtie.</b> ${link('Masicampo și Baumeister, 2011', 'https://doi.org/10.1037/a0024192')} ${link('Scullin și colab., 2018', 'https://pubmed.ncbi.nlm.nih.gov/29058942/')}</li></ul>
<h3 class="sub">Obiectivele din bibliotecă</h3><ul class="notes">${goals}</ul><h3 class="sub">Ghidurile</h3><ul class="notes">${guides}</ul></details>
<p class="hint center build">Cadran, versiunea ${esc(build)}</p>`;
}

function sentText(): string {
  const at = lastSent();
  if (!at) return 'Încă netrimis.';
  const m = Math.round((Date.now() - at) / 60000);
  return `Trimis ${m < 1 ? 'acum' : m < 60 ? `acum ${m} min` : m < 1440 ? `acum ${Math.round(m / 60)} h` : `acum ${Math.round(m / 1440)} zile`}.`;
}
function alarmsPanel(): string {
  const file = `<details class="fold-in"><summary>Sau un fișier, o singură dată</summary><p class="hint">Cu alarmă la tot ce are oră în următoarele două săptămâni. Nu se mai schimbă după aceea.</p><div class="acts"><button class="pill" data-act="ics">Doar planul</button><button class="pill" data-act="ics" data-habits="1">Planul și obiceiurile</button></div></details>`;
  if (!state.cal) return `<section class="panel" data-key="alarms"><header class="ph"><h2>Alarme</h2></header><p class="lead">O aplicație pusă pe ecranul principal nu poate suna singură, Calendarul telefonului poate. Îl abonezi o dată la Cadran și de atunci programările și tot ce are oră îți sună singure; orice schimbare ajunge acolo în câteva minute.</p><div class="acts"><button class="pill full" data-act="cal-on">Leagă Calendarul</button></div><p class="hint">Planul stă pe un server sub un cod secret, pe care îl știu doar aplicația și Calendarul tău. Fără cont și fără e-mail.</p>${file}</section>`;
  return `<section class="panel" data-key="alarms"><header class="ph"><h2>Alarme</h2></header><p class="lead">Calendarul e legat. ${sentText()}</p><div class="acts"><a class="pill full" href="${feedUrl(state.cal.key)}">Adaugă în Calendar</a><button class="pill" data-act="cal-send">Trimite acum</button></div>
${toggle('Sună și obiceiurile', state.cal.habits, 'data-act="cal-habits"')}
<ol class="notes steps-cal"><li>Apasă <b>Adaugă în Calendar</b>, apoi <b>Abonează-te</b> și <b>Adaugă</b>.</li><li>Pe iPhone: Setări → Calendar → Conturi → Calendare abonate → Cadran: <b>Elimină alertele</b> trebuie să fie oprit, altfel nu sună.</li><li>Setări → Calendar → Conturi → <b>Preluare date noi</b>: la 15 minute, ca schimbările să ajungă repede.</li></ol>
<div class="acts end"><button class="quiet" data-act="cal-off">Dezleagă Calendarul</button></div>${file}</section>`;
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
const type = (d: DOMStringMap) => state.shiftTypes.find((t) => t.id === d['id']);
export const settingActs: Record<string, (d: DOMStringMap) => void> = {
  lacquer(d) { const to = d['to']; if (isTheme(to)) { haptic(); act(() => { state.theme = to; }); } },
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
  'cal-on'() { haptic(); act(() => { state.cal = { key: newKey(), habits: false }; }); void sendNow().then((ok) => { render(); toast(ok ? 'Gata. Acum apasă „Adaugă în Calendar”.' : 'N-am putut trimite planul. Verifică internetul și apasă „Trimite acum”.'); }); },
  'cal-send'() { haptic(); void sendNow().then((ok) => { render(); toast(ok ? 'Planul e trimis. Calendarul îl ia la următoarea preluare.' : 'N-am putut trimite. Verifică internetul.'); }); },
  'cal-habits'() { if (state.cal) { const cal = state.cal; act(() => { cal.habits = !cal.habits; }); } },
  'cal-off'() { openSheet(() => `<header class="title"><div><h2>Dezlegi Calendarul?</h2><p>Golesc calendarul de pe server, deci alarmele dispar din telefon la următoarea preluare. Abonamentul îl ștergi apoi din Setări → Calendar → Conturi.</p></div></header><div class="acts end"><button class="pill" data-act="close">Nu</button><button class="pill full" data-act="cal-off-now">Dezleagă</button></div>`); },
  'cal-off-now'() { closeSheet(); void clearRemote().then((ok) => { act(() => { delete state.cal; }); toast(ok ? 'Calendarul e dezlegat.' : 'Dezlegat aici, dar n-am putut goli calendarul: șterge abonamentul din Setări → Calendar.'); }); },
  export() { void hand(`cadran-${today()}.json`, 'application/json', written(state)).then((given) => { if (given) act(() => { state.said['copied'] = today(); }, 'Copia e făcută'); }); },
  wipe() { openSheet(() => `<header class="title"><div><h2>Ștergi tot?</h2><p>Dispar ${count(state.habits.length, 'obicei', 'obiceiuri')}, ${count(state.items.length, 'lucru', 'lucruri')} din plan, ${count(state.goals.length, 'obiectiv', 'obiective')}, ${count(Object.keys(state.journal).length, 'pagină', 'pagini')} de jurnal, ${count(state.notes.length, 'notiță', 'notițe')}, pozele și toate bifele. Fără o copie nu le mai poți aduce înapoi.</p></div></header><button class="wide" data-act="export">Fă întâi o copie</button><div class="acts end"><button class="quiet" data-act="wipe-now">Șterge tot</button></div>`); },
  'wipe-now'() { const theme = state.theme; drop(); dropPhoto('cover'); dropPhoto('card'); closeSheet(); location.hash = '#/acasa'; adopt({ ...fresh(), theme }); },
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
  toast(`Copia e pusă la loc: ${count(next.habits.length, 'obicei', 'obiceiuri')}, ${count(next.items.length, 'lucru', 'lucruri')} din plan, ${count(next.goals.length, 'obiectiv', 'obiective')}.`, () => { const old = parse(before); if (old) adopt(old); });
}
