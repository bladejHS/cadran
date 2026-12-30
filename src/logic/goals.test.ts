import assert from 'node:assert/strict';
import { test } from 'node:test';
import { begin } from './acts.ts';
import { CATALOGUE } from './catalogue.ts';
import { TEMPLATES } from './goalbook.ts';
import { addGoal, addPlan, addStep, carry, fromTemplate, logMeasure, missing, nextStep, pace, progress, reached, removeGoal, toggleStep } from './goals.ts';
import { GUIDES } from './guides.ts';
import { look } from './habits.ts';
import { meanMood, promptOf, write, writtenRun, WRITTEN } from './journal.ts';
import { BOXES, inBox, setBox, unsorted } from './matrix.ts';
import { addNote, editNote, sorted } from './notes.ts';
import { standing } from './stages.ts';
import { fresh, parse, read, written } from './store.ts';
import { add } from './time.ts';
import { TIPS, tipOf } from './tips.ts';
import type { State } from './types.ts';

const T = '2027-03-10';
const world = (): State => ({ ...fresh(), born: '2027-03-01' });
const only = <V>(v: V | null | undefined): V => { assert.ok(v !== null && v !== undefined); return v; };
const odd = /[·→]|ş|ţ|Ş|Ţ/;

test('un obiectiv din bibliotecă are pașii datați până la termen și leagă obiceiurile', () => {
  const s = world();
  begin('pasi', T, s);
  const g = only(fromTemplate('pasi', T, s, ['dupamasa'], 3500));
  assert.equal(g.due, add(T, 70));
  assert.equal(g.steps.at(-1)?.due, g.due);
  assert.ok(g.steps.every((x, i, all) => i === 0 || (x.due ?? '') >= (all[i - 1]?.due ?? '')));
  assert.equal(g.measure?.from, 3500);
  assert.equal(g.habits.length, 2, 'pașii, care mergeau deja, și mersul după masă, început acum');
  assert.deepEqual(missing(g, T, s), []);
  assert.equal(fromTemplate('nimic', T, s), null);
});

test('progresul vine din număr când există, altfel din pași', () => {
  const s = world(), g = only(fromTemplate('fond', T, s));
  assert.equal(progress(g), 0);
  logMeasure(g, 1000, T); logMeasure(g, 2500, T);
  assert.equal(g.measure?.log.length, 1, 'a doua notare din aceeași zi o înlocuiește pe prima');
  assert.equal(progress(g), 0.5);
  assert.equal(reached(g), false); logMeasure(g, 5000, add(T, 3)); assert.equal(reached(g), true);
  const h = only(fromTemplate('casa', T, s)), first = only(nextStep(h));
  assert.equal(toggleStep(h, first.id, T), true);
  assert.equal(progress(h), 1 / h.steps.length);
  assert.notEqual(nextStep(h)?.id, first.id);
});

test('un număr care trebuie să scadă își arată progresul la fel', () => {
  const s = world(), g = only(fromTemplate('telefon', T, s));
  logMeasure(g, 180, T);
  assert.equal(progress(g), 0.5);
  logMeasure(g, 110, add(T, 1));
  assert.equal(reached(g), true);
});

test('ritmul compară progresul cu timpul trecut', () => {
  const s = world(), g = addGoal({ name: 'Carte', area: 4, why: '', due: add(T, 100), measure: { unit: 'pagini', from: 0, to: 100 }, steps: [] }, T, s);
  assert.equal(pace(g, add(T, 3)), null, 'prima săptămână nu spune nimic');
  logMeasure(g, 50, add(T, 50));
  assert.equal(pace(g, add(T, 50)), 'on');
  assert.equal(pace(g, add(T, 80)), 'behind');
  logMeasure(g, 90, add(T, 80));
  assert.equal(pace(g, add(T, 80)), 'ahead');
  assert.equal(pace({ ...g, due: null }, add(T, 80)), null);
});

test('pașii se adaugă și se bifează, obiectivul șters își ia și planurile', () => {
  const s = world(), g = addGoal({ name: 'Mutare', area: 2, why: '', due: null, measure: null, steps: ['Cutii', ' ', 'Camion'] }, T, s);
  assert.equal(g.steps.length, 2);
  assert.ok(g.steps.every((x) => x.due === null));
  assert.equal(addStep(g, '   ', null), null);
  only(addStep(g, 'Chei', T));
  const p = only(addPlan('Dacă e sâmbătă', 'atunci împachetez o cameră', g.id, s, 1));
  assert.equal(p.when, 'e sâmbătă'); assert.equal(p.then, 'împachetez o cameră');
  assert.equal(addPlan('', 'ceva', null, s, 1), null);
  removeGoal(g, s);
  assert.equal(s.goals.length, 0); assert.equal(s.plans.length, 0);
});

test('un obicei început pentru un obiectiv se leagă de el', () => {
  const s = world(), g = only(fromTemplate('liniste', T, s));
  assert.equal(g.habits.length, 0);
  assert.equal(missing(g, T, s).length, 4);
  assert.equal(carry(g, 'respiratie', T, s), true);
  assert.equal(g.habits.length, 1);
  assert.equal(missing(g, T, s).length, 3);
});

test('treapta unui obicei urcă odată cu bifele și coboară când iese rar', () => {
  const s = world(), h = only(begin('citit', add(T, -70), s));
  assert.equal(standing(h, add(T, -69), s).at, 0);
  for (let k = add(T, -70); k < T; k = add(k, 1)) (s.log[k] ??= {})[h.id] = { v: 20 };
  assert.equal(standing(h, T, s).at, 3);
  const low = only(begin('natura', add(T, -30), s));
  for (const k of [add(T, -13), add(T, -10), add(T, -6), add(T, -3)]) (s.log[k] ??= {})[low.id] = { v: 999 };
  assert.equal(standing(low, T, s).back, false, 'de două ori pe săptămână e tot ce cere');
  const d = only(begin('legume', add(T, -30), s)), back = standing(d, T, s);
  assert.equal(back.back, true);
  assert.match(back.now, /varianta scurtă/);
});

test('jurnalul ține ziua, șterge pagina goală și bifează scrisul după câteva rânduri', () => {
  const s = world(), h = only(begin('scris', T, s));
  assert.equal(write(T, { mood: 4 }, s, 1)?.mood, 4);
  write(T, { text: 'scurt' }, s, 2);
  assert.equal(look(h, T, s), 'open');
  write(T, { text: 'x'.repeat(WRITTEN) }, s, 3, 600);
  assert.equal(look(h, T, s), 'done');
  write(T, { text: 'y'.repeat(WRITTEN + 5) }, s, 4);
  assert.equal(look(h, T, s), 'done', 'a doua scriere nu scoate bifa');
  assert.equal(write(T, { mood: null, text: ' ' }, s, 5), null);
  assert.equal(s.journal[T], undefined);
  write(add(T, -1), { mood: 2 }, s, 6); write(add(T, -2), { mood: 4 }, s, 7);
  assert.equal(meanMood(T, 7, s), 3);
  assert.equal(writtenRun(T, s), 2);
  assert.equal(typeof promptOf(T), 'string');
});

test('notițele: fixate întâi, căutate fără diacritice, golite dispar', () => {
  const s = world(), a = only(addNote('Rețetă de supă', s, 1)), b = only(addNote('Parola wifi la bunici', s, 2));
  assert.deepEqual(sorted(s).map((n) => n.id), [b.id, a.id]);
  a.pinned = true;
  assert.deepEqual(sorted(s).map((n) => n.id), [a.id, b.id]);
  assert.deepEqual(sorted(s, 'reteta').map((n) => n.id), [a.id]);
  editNote(a, '   ', s, 3);
  assert.equal(s.notes.length, 1);
  assert.equal(addNote('  ', s, 4), null);
});

test('matricea ține doar lucrurile care nu se repetă și nu sunt gata', () => {
  const s = world();
  s.items.push({ id: 'a', name: 'A', area: 0, day: T, at: null, long: 30, repeat: null, until: null, done: false, over: {}, resume: '', moved: 0 });
  s.items.push({ id: 'b', name: 'B', area: 0, day: null, at: null, long: 30, repeat: null, until: null, done: false, over: {}, resume: '', moved: 0 });
  s.items.push({ id: 'c', name: 'C', area: 0, day: T, at: null, long: 30, repeat: { type: 'every', n: 1 }, until: null, done: false, over: {}, resume: '', moved: 0 });
  const [a] = s.items; assert.ok(a);
  assert.equal(unsorted(s).length, 2);
  setBox(a, 1); assert.deepEqual(inBox(1, s).map((i) => i.id), ['a']);
  setBox(a, 1); assert.equal(a.box, undefined, 'a doua apăsare îl scoate din cutie');
  assert.equal(BOXES.length, 4);
});

test('copia veche, cu cadranul, devine temă, iar obiectivele, jurnalul și notițele trec dus-întors', () => {
  const old = { ...JSON.parse(written(world())), dial: 'salvie', opening: 'always' };
  delete old.theme; delete old.goals; delete old.journal; delete old.notes; delete old.plans;
  const s = only(read(old));
  assert.equal(s.theme, 'salvie');
  assert.equal(only(read({ ...JSON.parse(written(world())), theme: 'onix' })).theme, 'hartie', 'temele întunecate de dinainte devin Hârtie');
  assert.deepEqual(s.goals, []); assert.deepEqual(s.notes, []);
  const g = only(fromTemplate('fond', T, s)); logMeasure(g, 300, T);
  g.woop = { wish: 'Liniște', outcome: 'Dorm bine', obstacle: 'Telefonul', plan: 'Dacă iau telefonul, atunci îl las pe hol' };
  addPlan('vine pofta', 'beau apă', g.id, s, 5);
  write(T, { mood: 5, energy: 3, text: 'Bună zi' }, s, 9);
  addNote('Ceva', s, 10);
  s.items.push({ id: 'z', name: 'Z', area: 0, day: null, at: null, long: 30, repeat: null, until: null, done: false, over: {}, resume: '', moved: 0, box: 2 });
  const back = only(parse(written(s)));
  assert.deepEqual(back.goals, s.goals); assert.deepEqual(back.plans, s.plans); assert.deepEqual(back.journal, s.journal); assert.deepEqual(back.notes, s.notes);
  assert.equal(back.items.find((i) => i.id === 'z')?.box, 2);
  assert.equal(read({ ...JSON.parse(written(s)), goals: [{ id: 'x', name: '' }], journal: { [T]: { mood: 9, energy: null, text: '' } } })?.goals.length, 0);
});

test('biblioteca, ghidurile și ideile zilei sunt întregi și scrise curat', () => {
  const seeds = new Set(CATALOGUE.map((c) => c.id)), guides = new Set(GUIDES.map((g) => g.id)), templates = new Set(TEMPLATES.map((t) => t.id));
  for (const t of TEMPLATES) {
    assert.ok(t.steps.length >= 3 && t.weeks > 0 && t.line && t.why, t.id);
    assert.ok(t.habits.every((h) => seeds.has(h)), t.id);
    assert.ok(guides.has(t.guide), t.id);
    assert.ok(!t.link || t.link.startsWith('https://'), t.id);
    assert.ok(!odd.test(JSON.stringify(t)), t.id);
  }
  for (const g of GUIDES) {
    assert.ok(g.stages.length >= 3 && g.sources.length, g.id);
    assert.ok(g.goals.every((x) => templates.has(x)), g.id);
    assert.ok(g.sources.every(([, link]) => link.startsWith('https://')), g.id);
    assert.ok(!odd.test(JSON.stringify(g)), g.id);
  }
  assert.ok(TIPS.every((t) => t.link.startsWith('https://') && !odd.test(t.text)));
  assert.notEqual(tipOf(T).text, tipOf(add(T, 1)).text);
});
