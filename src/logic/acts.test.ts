import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addItem, begin, closeDay, end, follow, moveTo, pause, place, removeItem, resume, setGoal, setRepeat, setSpecial, setTop, setValue, tick, toggleItem, wakeAt } from './acts.ts';
import { chores, dayScore, look, streak } from './habits.ts';
import { fits, reading } from './now.ts';
import { slots } from './plan.ts';
import { carryOn, rota } from './rota.ts';
import { fresh, parse, written } from './store.ts';
import { add } from './time.ts';
import type { State } from './types.ts';

const T = '2027-03-10';
const world = (): State => ({ ...fresh(), born: '2027-03-01' });
const mark = (s: State, id: string) => s.log[T]?.[id];
const only = <V>(v: V | null | undefined): V => { assert.ok(v !== null && v !== undefined); return v; };

test('o bifă se pune și se ia înapoi', () => {
  const s = world(), h = only(begin('pasi', '2027-03-01', s)); assert.equal(begin('pasi', T, s), h); assert.equal(s.habits.length, 1);
  assert.equal(tick(h, T, s, 600), true); assert.deepEqual(s.log[T]?.[h.id], { v: 5000, at: 600 }); assert.equal(tick(h, T, s), false); assert.equal(s.log[T], undefined);
  setValue(h, T, 3200, s, 700); assert.equal(look(h, T, s), 'part'); setSpecial(h, T, 'small', s, 710); assert.equal(look(h, T, s), 'small'); assert.equal(mark(s, h.id)?.v, 3200);
  setValue(h, T, 5200, s); assert.deepEqual([look(h, T, s), mark(s, h.id)?.s], ['done', undefined]); setValue(h, T, 0, s); assert.equal(look(h, T, s), 'open');
  setSpecial(h, T, 'skip', s); assert.equal(look(h, T, s), 'skip'); assert.equal(dayScore(T, s).due, 0); setSpecial(h, T, 'skip', s); assert.equal(look(h, T, s), 'open');
  setGoal(h, 6000, T); setGoal(h, 7000, T); assert.deepEqual(h.goals, [['2027-03-01', 5000], [T, 7000]]);
});
test('trezirea se judecă după ora din plan', () => {
  const s = world(), h = only(begin('somn', '2027-03-01', s));
  assert.equal(wakeAt(T, 445, s), 'done'); assert.equal(wakeAt(T, 465, s), 'small'); assert.equal(look(h, T, s), 'small'); assert.equal(wakeAt(T, 520, s), 'slip'); assert.equal(look(h, T, s), 'slip'); assert.equal(s.woke[T], 520);
});
test('pauza și reluarea nu rup seria', () => {
  const s = world(), h = only(begin('citit', '2027-03-01', s));
  for (let k = '2027-03-01'; k < '2027-03-05'; k = add(k, 1)) tick(h, k, s);
  pause(h, '2027-03-05'); assert.equal(chores('2027-03-06', s).length, 0); resume(h, '2027-03-09'); assert.deepEqual(h.paused, [['2027-03-05', '2027-03-08']]);
  tick(h, '2027-03-09', s); assert.equal(streak(h, T, s).now, 5);
  end(h, T, s); assert.equal(h.until, '2027-03-09'); assert.equal(begin('citit', '2027-03-15', s), h); assert.equal(h.until, null); assert.equal(chores('2027-03-12', s).length, 0); assert.equal(chores('2027-03-15', s).length, 1);
  const n = only(begin('ordine', T, s)); end(n, T, s); assert.equal(s.habits.length, 1);
});
test('lucrurile se pun, se mută și se scot', () => {
  const s = world(), a = addItem({ name: 'Raport', area: 0, day: T, at: null, long: 30, repeat: null }, true, s), r = addItem({ name: 'Gunoi', area: 2, day: T, at: 1140, long: 10, repeat: { type: 'every', n: 1 } }, false, s);
  assert.deepEqual(s.tops[T], [a.id]); place(a, T, 600, 45); assert.deepEqual([a.at, a.long], [600, 45]); place(r, '2027-03-11', 1200, 20); assert.equal(r.at, 1140); assert.equal(slots('2027-03-11', s)[0]?.at, 1200);
  moveTo(a, T, '2027-03-12', s); assert.deepEqual([a.day, a.moved, s.tops[T]], ['2027-03-12', 1, undefined]);
  const copy = moveTo(r, '2027-03-13', '2027-03-14', s); assert.notEqual(copy, r); assert.equal(slots('2027-03-13', s).length, 0); assert.equal(slots('2027-03-14', s).length, 2);
  assert.equal(toggleItem(r, T), true); assert.equal(toggleItem(r, T), false); assert.equal(r.over[T], undefined); toggleItem(r, T);
  removeItem(r, '2027-03-15', true, s); assert.equal(r.until, '2027-03-14'); removeItem(r, '2027-03-12', false, s); assert.equal(slots('2027-03-12', s).length, 1); removeItem(a, '2027-03-12', true, s); assert.ok(!s.items.includes(a));
  const w = addItem({ name: 'x', area: 1, day: null, at: 500, long: 30, repeat: { type: 'month' } }, true, s); assert.deepEqual([w.at, w.repeat], [null, null]); toggleItem(w, T); assert.equal(w.day, T);
  const four = ['1', '2', '3', '4'].map((name) => addItem({ name, area: 0, day: T, at: null, long: 30, repeat: null }, false, s)); assert.deepEqual(four.map((i) => setTop(i, T, s)), [true, true, true, false]);
  assert.deepEqual(parse(written(s)), s);
});
test('ziua se închide cu tot ce ține de ea', () => {
  const s = world(), a = only(begin('inchide', '2027-03-01', s)), b = only(begin('bine', '2027-03-01', s));
  closeDay(T, 'unu\ndoi', s, 1, 1380); assert.deepEqual([look(a, T, s), look(b, T, s)], ['done', 'small']); assert.deepEqual(s.closed[T], { at: 1, good: 'unu\ndoi', done: 2, due: 2 });
  closeDay(T, 'unu\ndoi\ntrei', s, 2, 1380); assert.equal(look(b, T, s), 'done');
});
test('sfaturile se aplică dintr-o apăsare', () => {
  const s = world(); s.queue = ['lumina', 'citit']; assert.ok(follow('seed:lumina', T, s, 600)); assert.deepEqual([s.queue, s.habits.length], [['citit'], 1]);
  const h = only(s.habits[0]); assert.ok(follow(`goal:${h.id}:15`, T, s, 600)); assert.equal(h.goals.at(-1)?.[1], 15); assert.ok(follow(`hour:${h.id}:900`, T, s, 600)); assert.equal(h.at, 900);
  assert.ok(follow(`small:${h.id}`, T, s, 600)); assert.equal(look(h, T, s), 'small'); assert.ok(follow(`pause:${h.id}`, T, s, 600)); assert.equal(chores(T, s).length, 0); assert.equal(follow('behind', T, s, 600), false);
});
test('ce spune cadranul despre un minut', () => {
  const s = world(), say = (m: number, live = true) => { const r = reading(T, m, s, live); return `${r.head} / ${r.sub}`; };
  assert.equal(say(300), 'Somn / Trezire la 07:00, peste 2 h'); s.woke[T] = 295; assert.equal(say(300), 'Liber până la 23:00 / Apoi e ora de somn'); assert.equal(say(300, false), 'Somn / Până la 07:00'); delete s.woke[T]; assert.equal(say(600), 'Liber până la 23:00 / Apoi e ora de somn'); assert.equal(say(1400), 'E ora de somn / Trezire la 07:00, peste 7 h 40 min');
  const a = addItem({ name: 'Raport', area: 0, day: T, at: 660, long: 60, repeat: null }, false, s);
  assert.equal(say(600), 'Liber până la 11:00 / Apoi „Raport”, 1 h, peste 1 h'); assert.equal(say(690), 'Raport / Până la 12:00, încă 30 min'); assert.equal(say(690, false), 'Raport / 11:00–12:00');
  addItem({ name: 'Mail', area: 0, day: T, at: null, long: 20, repeat: null }, false, s); assert.equal(say(600), 'Liber până la 11:00 / Încape „Mail”, 20 min'); assert.equal(fits(T, 600, 15, s), null);
  toggleItem(a, T); assert.equal(reading(T, 690, s, true).head, 'Liber până la 23:00'); assert.equal(say(690, false), 'Raport / 11:00–12:00, făcut');
  s.shiftWork = true; s.shifts[T] = 's3'; assert.equal(say(1330), 'În tură până la 06:00 / Mai sunt 7 h 50 min'); assert.equal(say(1150), 'Pui de somn / Până la 20:00, înaintea turei');
  assert.equal(say(1830), 'Culcare la 07:00 / Peste 30 min. Acum nu mai începi nimic nou.'); assert.equal(reading(T, 1830, s, true).go, null); assert.equal(say(1830, false), 'Liber până la 07:00 / Apoi e ora de somn');
  for (let m = -60; m < 2000; m += 7) for (const live of [true, false]) assert.ok(!/undefined|NaN|Infinity|„”/.test(`${reading(T, m, s, live).head}${reading(T, m, s, live).sub}`), `${m}`);
});
test('rotația turelor se recunoaște și merge mai departe', () => {
  const s = world(), pattern = ['s1', 's1', 's2', 's2', 's3', 's3', '', ''];
  for (let i = 0; i < 12; i++) { const id = pattern[i % 8]; if (id) s.shifts[add('2027-03-01', i)] = id; }
  const r = only(rota(s)); assert.deepEqual([r.length, r.from, r.last], [8, '2027-03-01', '2027-03-12']); assert.deepEqual(carryOn(r, 6), { '2027-03-13': 's3', '2027-03-14': 's3', '2027-03-17': 's1', '2027-03-18': 's1' });
  const w = world(); for (const i of [0, 1, 2, 3, 4, 7, 8, 9, 10, 11]) w.shifts[add('2027-03-01', i)] = 'p'; assert.equal(only(rota(w)).length, 7); assert.equal(Object.keys(carryOn(only(rota(w)), 16)).length, 10);
  const same = world(); for (const i of [0, 1, 2, 3, 4]) same.shifts[add('2027-03-01', i)] = 's1'; assert.equal(rota(same), null, 'cinci zile la fel nu sunt încă o rotație');
  assert.equal(rota(world()), null); assert.equal(rota({ shifts: { '2027-03-01': 's1', '2027-03-02': 's2', '2027-03-04': 's3' } }), null);
});
test('cât de des se repetă se schimbă de la ziua aceea înainte', () => {
  const s = world(), a = addItem({ name: 'Plante', area: 2, day: '2027-03-01', at: 600, long: 10, repeat: { type: 'every', n: 1 } }, false, s);
  assert.equal(setRepeat(a, '2027-03-03', { type: 'every', n: 7 }, s), a); assert.equal(slots('2027-03-03', s).length, 1); assert.equal(slots('2027-03-04', s).length, 0);
  toggleItem(a, '2027-03-03'); s.tops['2027-03-10'] = [a.id]; toggleItem(a, '2027-03-10'); const b = setRepeat(a, '2027-03-10', { type: 'every', n: 2 }, s);
  assert.notEqual(b, a); assert.equal(a.until, '2027-03-09'); assert.deepEqual(['2027-03-03', '2027-03-10', '2027-03-11', '2027-03-12'].map((k) => slots(k, s).map((x) => [x.item.id, x.done])), [[[a.id, true]], [[b.id, true]], [], [[b.id, false]]]); assert.deepEqual(s.tops['2027-03-10'], [b.id]);
  const once = setRepeat(b, '2027-03-10', null, s); assert.equal(once, b); assert.deepEqual([b.done, b.repeat, b.over, b.day], [true, null, {}, '2027-03-10']); setRepeat(b, '2027-03-10', { type: 'month' }, s); assert.deepEqual([b.done, b.over], [false, { '2027-03-10': { done: true } }]);
  assert.deepEqual(parse(written(s)), s);
});
