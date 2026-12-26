import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CATALOGUE, chosen, plant, seedOf } from './catalogue.ts';
import { nextInLine, notes, report, tune } from './coach.ts';
import { forget, record } from './focus.ts';
import { chores, dayScore, look, rate, reserve, strength, streak, weekState } from './habits.ts';
import { fresh, parse, read, written } from './store.ts';
import { add, type DayKey } from './time.ts';
import type { Habit, Rhythm, State } from './types.ts';

const T = '2027-03-10'; // a Wednesday
function habit(id: string, over: Partial<Habit> = {}): Habit {
  return { id, seed: null, name: id, area: 1, kind: 'check', unit: '', goals: [['2027-01-01', 1]], small: 'puțin', cue: '', moment: 'evening', at: null, ahead: null, rhythm: { type: 'daily' }, avoid: false, since: '2027-01-01', until: null, paused: [], ...over };
}
const world = (...habits: Habit[]): State => ({ ...fresh(), born: '2027-01-01', habits, said: { copied: '2027-03-01' } });
function keep(s: State, id: string, from: DayKey, to: DayKey, v = 1): void { for (let k = from; k <= to; k = add(k, 1)) (s.log[k] ??= {})[id] = { v }; }

test('seria trece peste o zi sărită și ține ziua de azi deschisă', () => {
  const s = world(habit('a')), a = s.habits[0]; assert.ok(a);
  keep(s, 'a', '2027-03-01', '2027-03-09'); (s.log['2027-03-05'] ??= {})['a'] = { v: 0, s: 'skip' };
  assert.deepEqual(streak(a, T, s), { now: 8, best: 8, weeks: false });
  delete s.log['2027-03-08']?.['a']; assert.equal(streak(a, T, s).now, 1);
  (s.log['2027-03-08'] ??= {})['a'] = { v: 0, s: 'small' }; assert.equal(streak(a, T, s).now, 8);
});
test('puterea crește încet și nu se pierde dintr-o zi ratată', () => {
  const s = world(habit('a', { since: '2027-01-04' })), a = s.habits[0]; assert.ok(a);
  keep(s, 'a', '2027-01-04', '2027-03-09'); const full = strength(a, T, s);
  assert.ok(full > 0.95 && full <= 1, `${full}`);
  delete s.log['2027-03-09']?.['a']; const less = strength(a, T, s); assert.ok(less > 0.88 && less < full, `${less}`);
  const b = habit('b', { since: '2027-02-24' }); s.habits.push(b); keep(s, 'b', '2027-02-24', '2027-03-09'); const two = strength(b, T, s); assert.ok(two > 0.45 && two < 0.6, `${two}`);
});
test('de trei ori pe săptămână', () => {
  const s = world(habit('w', { rhythm: { type: 'week', times: 3 } })), w = s.habits[0]; assert.ok(w);
  assert.deepEqual(weekState(w, T, s), { done: 0, before: 0, times: 3, left: 5, must: false });
  assert.equal(weekState(w, '2027-03-12', s)?.must, true);
  keep(s, 'w', '2027-03-08', '2027-03-08'); assert.equal(dayScore(T, s).due, 0); assert.equal(chores(T, s).length, 1);
  keep(s, 'w', '2027-03-09', '2027-03-10'); assert.deepEqual(dayScore(T, s), { done: 1, due: 1 }); assert.equal(chores('2027-03-11', s).length, 0);
  for (const d of ['2027-03-01', '2027-03-03', '2027-03-05']) keep(s, 'w', d, d);
  assert.deepEqual(streak(w, T, s), { now: 2, best: 2, weeks: true });
  assert.deepEqual(rate(w, '2027-03-01', '2027-03-07', T, s), { done: 3, due: 3 });
});
test('ținta, partea făcută și varianta scurtă', () => {
  const s = world(habit('p', { kind: 'count', goals: [['2027-01-01', 5000], ['2027-03-05', 6000]] })), p = s.habits[0]; assert.ok(p);
  keep(s, 'p', '2027-03-04', '2027-03-06', 5500);
  assert.deepEqual(['2027-03-04', '2027-03-05', '2027-03-07'].map((k) => look(p, k, s)), ['done', 'part', 'open']);
  (s.log['2027-03-05'] ??= {})['p'] = { v: 5500, s: 'small' }; assert.equal(look(p, '2027-03-05', s), 'small');
});
test('zilele din ture și cele de pauză', () => {
  const s = world(habit('n', { rhythm: { type: 'night' } }), habit('f', { rhythm: { type: 'free' } }), habit('z', { paused: [['2027-03-09', null]] }), habit('d', { rhythm: { type: 'days', days: [2] } }));
  s.shiftWork = true; s.shifts[T] = 's3';
  assert.deepEqual(chores(T, s).map((c) => c.habit.id).sort(), ['d', 'n']); assert.deepEqual(chores('2027-03-11', s).map((c) => c.habit.id), ['f']);
});
test('rezerva pe șapte zile nu ceartă ziua de azi', () => {
  const s = world(habit('a')); keep(s, 'a', '2027-03-01', '2027-03-09'); assert.equal(reserve(T, s), 1);
  delete s.log['2027-03-07']?.['a']; assert.ok(Math.abs(reserve(T, s) - 5 / 6) < 1e-9); assert.equal(reserve('2027-01-01', world(habit('a'))), 0);
});
test('ținta urcă și coboară câte o treaptă, abia după șapte zile', () => {
  const seed = seedOf('pasi'); assert.ok(seed);
  const s = world(plant(seed, 'p', '2027-02-20', 5000)), p = s.habits[0]; assert.ok(p);
  keep(s, 'p', '2027-03-03', '2027-03-08', 5200); assert.deepEqual(tune(p, T, s), { up: true, goal: 6000 });
  p.goals.push(['2027-03-05', 6000]); assert.equal(tune(p, T, s), null);
  p.goals = [['2027-02-20', 7000]]; assert.deepEqual(tune(p, T, s), { up: false, goal: 6000 });
  p.goals = [['2027-02-20', 8000]]; keep(s, 'p', '2027-03-01', '2027-03-09', 9000); assert.equal(tune(p, T, s), null);
});
test('alege zece, iar următorul intră când primele țin', () => {
  for (const aims of [[], ['energie'], ['minte', 'timp'], ['corp'], ['liniste']] as const) { const ten = chosen([...aims]); assert.equal(new Set(ten).size, 10); assert.ok(ten.every((id) => seedOf(id)), ten.join()); }
  assert.deepEqual(chosen([]).slice(0, 3), ['somn', 'pasi', 'focus']); assert.ok(chosen(['liniste']).slice(0, 5).includes('respiratie'));
  const s = world(habit('a', { since: '2027-03-01' })); s.born = '2027-03-01'; s.queue = ['lumina'];
  assert.equal(nextInLine(T, s), null); keep(s, 'a', '2027-03-01', '2027-03-09'); assert.equal(nextInLine(T, s), 'lumina'); assert.equal(nextInLine('2027-03-06', s), null);
  assert.ok(notes(T, 600, s).some((n) => n.act?.code === 'seed:lumina')); s.said['next:lumina'] = T; assert.equal(notes(T, 600, s).length, 0);
});
test('o lipsă de ieri se spune, două vechi nu', () => {
  const s = world(habit('a')); keep(s, 'a', '2027-03-01', '2027-03-08'); assert.deepEqual(notes(T, 1200, s).map((n) => n.act?.code), ['small:a']); assert.deepEqual(notes(T, 600, s), [], 'dimineața nu se vorbește de un obicei de seară');
  delete s.log['2027-03-08']?.['a']; assert.deepEqual(notes(T, 1200, s), []);
});
test('minutele de concentrare ajung la obicei și se pot lua înapoi', () => {
  const seed = seedOf('focus'); assert.ok(seed);
  const s = world(plant(seed, 'f', '2027-03-01')), f = s.habits[0]; assert.ok(f);
  const x = { day: T, start: 1, minutes: 25, asked: 25, item: null, habit: null, name: '', area: 0 as const }, y = { ...x, minutes: 10 };
  record(x, 600, s); assert.equal(look(f, T, s), 'part'); record(y, 700, s); assert.equal(look(f, T, s), 'done'); assert.equal(s.log[T]?.['f']?.v, 35);
  forget(y, s); assert.equal(s.log[T]?.['f']?.v, 25); forget(x, s); assert.equal(s.log[T]?.['f'], undefined);
});
test('bilanțul săptămânii', () => {
  const s = world(habit('a'), habit('b', { rhythm: { type: 'week', times: 3 } })); keep(s, 'a', '2027-02-22', '2027-03-06');
  const r = report('2027-03-03', T, s); assert.deepEqual([r.from, r.to, r.done, r.due], ['2027-03-01', '2027-03-07', 6, 10]); assert.ok(r.good.length && r.bad.length, JSON.stringify(r));
  for (const line of [...r.good, ...r.bad, ...r.next.map((n) => n.text)]) assert.ok(!/undefined|NaN|\s{2}|·|→/.test(line), line);
});
test('ce iese pe fișier se întoarce la fel, iar un fișier străin nu intră', () => {
  const s = world(habit('a', { rhythm: { type: 'days', days: [1, 3] } }), habit('b', { rhythm: { type: 'week', times: 2 } as Rhythm })); keep(s, 'a', '2027-03-01', '2027-03-03'); s.shifts[T] = 's3'; s.woke[T] = 430;
  s.items.push({ id: 'i', name: 'x', area: 2, day: T, at: 600, long: 30, repeat: { type: 'every', n: 2 }, until: null, done: false, over: { [T]: { done: true } }, resume: '', moved: 1 }); s.tops[T] = ['i'];
  s.closed[T] = { at: 5, good: 'da', done: 1, due: 2 }; s.said['x'] = T;
  assert.deepEqual(parse(written(s)), s); assert.equal(read({ habits: [] }), null); assert.equal(parse('{"v":1}'), null); assert.equal(parse('nu'), null);
  const bad = read({ app: 'cadran', habits: [{ id: 'q', name: 'ok', since: '2027-01-01', goals: 'x', rhythm: 7, area: 99 }, { name: 'fără id' }], log: { '2027-99-01': {}, [T]: { q: { v: 'x' } } }, items: [null, 3], wake: 'x' });
  assert.equal(bad?.habits.length, 1); assert.deepEqual(bad?.habits[0]?.goals, [['2027-01-01', 1]]); assert.equal(bad?.wake, 420); assert.deepEqual(Object.keys(bad?.log ?? {}), [T]);
});
test('catalogul e întreg', () => {
  assert.equal(new Set(CATALOGUE.map((c) => c.id)).size, CATALOGUE.length);
  for (const c of CATALOGUE) { assert.ok(c.line && c.why && c.small && c.cue && c.how.length && c.aims.length, c.id); assert.ok(!c.link || c.link.startsWith('https://'), c.id); assert.ok(c.proof === 0 || (c.source && c.link), c.id); assert.ok(!/[·→]|ş|ţ/.test(JSON.stringify(c)), c.id); }
});
test('o plimbare cronometrată nu e concentrare', () => {
  const walk = seedOf('dupamasa'), work = seedOf('focus'); assert.ok(walk && work);
  const s = world(plant(walk, 'w', '2027-03-01'), plant(work, 'f', '2027-03-01')), base = { day: T, start: 1, minutes: 10, asked: 10, item: null, name: '', area: 1 as const };
  record({ ...base, habit: 'w' }, 800, s); assert.deepEqual([s.sessions.length, s.log[T]?.['w']?.v, s.log[T]?.['f']], [0, 10, undefined]);
  record({ ...base, habit: null }, 800, s); assert.deepEqual([s.sessions.length, s.log[T]?.['f']?.v], [1, 10]);
});
test('o săptămână cu pauză nu rupe seria și nu cere bife', () => {
  const s = world(habit('w', { rhythm: { type: 'week', times: 2 }, paused: [['2027-02-22', '2027-02-28']] })), w = s.habits[0]; assert.ok(w);
  for (const d of ['2027-02-15', '2027-02-17', '2027-03-02', '2027-03-04']) keep(s, 'w', d, d);
  assert.equal(streak(w, T, s).now, 2); assert.deepEqual(rate(w, '2027-02-22', '2027-02-28', T, s), { done: 0, due: 0 }); assert.deepEqual(rate(w, '2027-03-01', '2027-03-07', T, s), { done: 2, due: 2 });
});
test('nopțile cu varianta scurtă nu coboară ținta', () => {
  const seed = seedOf('pasi'); assert.ok(seed);
  const s = world(plant(seed, 'p', '2027-02-10', 6000)), p = s.habits[0]; assert.ok(p); s.shiftWork = true;
  for (let k = '2027-02-10'; k < T; k = add(k, 1)) (s.log[k] ??= {})['p'] = { v: 6100 };
  for (let k = '2027-03-04'; k < T; k = add(k, 1)) { s.shifts[k] = 's3'; (s.log[k] ??= {})['p'] = { v: 0, s: 'small' }; }
  assert.deepEqual(tune(p, T, s), { up: true, goal: 7000 }); s.easy = []; assert.equal(tune(p, T, s)?.up, false);
});
test('un sfat amânat revine după două săptămâni', () => {
  const s = world(habit('a', { since: '2027-02-01' })); s.queue = ['nu mai există', 'lumina']; keep(s, 'a', '2027-02-01', T); const has = () => notes(T, 600, s).some((n) => n.id === 'next:lumina');
  assert.ok(has()); s.said['next:lumina'] = add(T, -13); assert.ok(!has()); s.said['next:lumina'] = add(T, -14); assert.ok(has());
});
test('ce mai încape din săptămână se spune cinstit', () => {
  const s = world(habit('w', { rhythm: { type: 'week', times: 3 } })), said = (k: DayKey) => notes(k, 600, s).find((n) => n.id.startsWith('must'))?.text;
  assert.equal(said('2027-03-11'), undefined); assert.equal(said('2027-03-12'), '„w”: mai sunt 3 de făcut săptămâna asta și doar 3 zile, cu tot cu azi.'); assert.equal(said('2027-03-13'), '„w”: din cele 3 de săptămâna asta mai încap 2, cu tot cu azi.'); assert.equal(said('2027-03-14'), '„w”: din cele 3 de săptămâna asta mai încap unul singur, azi.');
  keep(s, 'w', '2027-03-08', '2027-03-09'); assert.equal(said('2027-03-14'), '„w”: mai e unul de făcut săptămâna asta, iar azi e ultima zi.');
});
