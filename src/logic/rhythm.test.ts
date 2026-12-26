import assert from 'node:assert/strict';
import { test } from 'node:test';
import { closingAt, dayAt, hourOf, momentAt, shapeOf } from './rhythm.ts';
import { sun, moon } from './sky.ts';
import { FIXED, fresh, LONG, THREE } from './store.ts';
import { add, between, count, isKey, monday, near, span, weekday } from './time.ts';

const base = { ...fresh(), shiftWork: true, shiftTypes: [...THREE, ...LONG, ...FIXED] };
const at = (y: number, m: number, d: number, h: number, min = 0) => new Date(y, m - 1, d, h, min).getTime();

test('zilele și cum se spun', () => {
  assert.equal(add('2027-02-28', 1), '2027-03-01'); assert.equal(between('2027-03-27', '2027-03-29'), 2); assert.equal(weekday('2027-01-15'), 4); assert.equal(monday('2027-01-17'), '2027-01-11');
  assert.equal(isKey('2027-02-30'), false); assert.equal(near('2027-01-16', '2027-01-15'), 'mâine');
  assert.deepEqual([1, 2, 19, 20, 100, 101, 119, 120, 0].map((n) => count(n, 'zi', 'zile')), ['1 zi', '2 zile', '19 zile', '20 de zile', '100 de zile', '101 zile', '119 zile', '120 de zile', '0 zile']);
  assert.deepEqual([45, 60, 95].map(span), ['45 min', '1 h', '1 h 35 min']);
});
test('o zi liberă', () => {
  const d = shapeOf('2027-01-15', base);
  assert.deepEqual([d.wake, d.bed, d.slept.from, d.dawn], [420, 1380, -60, 240]);
  assert.equal(dayAt(at(2027, 1, 15, 1, 30), base), '2027-01-14'); assert.equal(dayAt(at(2027, 1, 15, 4, 0), base), '2027-01-15');
});
test('tura de dimineață cere culcare devreme', () => {
  const s = { ...base, shifts: { '2027-01-15': 's1' } };
  assert.equal(shapeOf('2027-01-15', s).wake, 285); assert.equal(shapeOf('2027-01-14', s).bed, 1440 + 285 - 480);
  assert.equal(momentAt('morning', shapeOf('2027-01-15', s)), 310); assert.equal(momentAt('afternoon', shapeOf('2027-01-15', s)), 900);
});
test('între două ture somnul se scurtează, nu dispare', () => {
  const s = { ...base, shifts: { '2027-01-15': 's2', '2027-01-16': 's1' } }, d = shapeOf('2027-01-15', s);
  assert.equal(d.bed, 1380); assert.equal(shapeOf('2027-01-16', s).wake + 1440 - d.bed, 345);
});
test('noaptea', () => {
  const s = { ...base, shifts: { '2027-01-15': 's3', '2027-01-16': 's3' } }, one = shapeOf('2027-01-15', s), two = shapeOf('2027-01-16', s), after = shapeOf('2027-01-17', s);
  assert.deepEqual([one.wake, one.bed, one.night], [420, 1440 + 420, true]); assert.deepEqual(one.nap, { from: 1110, to: 1200 });
  assert.equal(two.wake, 420 + 480); assert.equal(two.nap, null); assert.equal(after.wake, 420 + 300);
  // at half past six the night shift is over, and the day that began before it is still the one being lived
  assert.equal(dayAt(at(2027, 1, 16, 6, 30), s), '2027-01-15'); assert.equal(dayAt(at(2027, 1, 16, 9, 0), s), '2027-01-16');
  assert.equal(momentAt('afternoon', one), 1050, 'nu în puiul de somn'); assert.equal(momentAt('evening', one), 1200); assert.equal(momentAt('bed', one), 1440 + 390);
  assert.equal(hourOf({ moment: 'evening', at: 1380, ahead: null, rhythm: { type: 'daily' } }, one), 1200);
  assert.equal(hourOf({ moment: 'evening', at: null, ahead: null, rhythm: { type: 'night' } }, one), 1110);
});
test('orice zi are un interval de veghe și fiecare moment cade în el', () => {
  const ids = ['', 's1', 's2', 's3', 'z', 'n', 'p'];
  for (const a of ids) for (const b of ids) for (const c of ids) for (const wake of [300, 420, 600]) {
    const s = { ...base, wake, shifts: Object.fromEntries([['2027-01-14', a], ['2027-01-15', b], ['2027-01-16', c]].filter(([, x]) => x)) }, d = shapeOf('2027-01-15', s);
    // two shifts without even four hours between them are not a day anybody lives
    const type = (id: string) => s.shiftTypes.find((t) => t.id === id), long = (id: string) => { const t = type(id); return t ? t.to + (t.to <= t.from ? 1440 : 0) : 0; };
    if ((type(a) && type(b) && (type(b)?.from ?? 0) + 1440 - long(a) < 240) || (type(b) && type(c) && (type(c)?.from ?? 0) + 1440 - long(b) < 240)) continue;
    assert.ok(d.bed - d.wake >= 240, `${a}/${b}/${c}/${wake}: ${JSON.stringify(d)}`); assert.ok(d.dawn <= d.wake, `${a}/${b}/${c}/${wake} dawn ${d.dawn} ${d.wake}`);
    for (const m of ['wake', 'morning', 'noon', 'afternoon', 'evening', 'bed'] as const) { const t = momentAt(m, d); assert.ok(t >= d.wake && t <= d.bed, `${a}/${b}/${c}/${wake} ${m} ${t} ${JSON.stringify(d)}`); if (d.shift && m !== 'noon' && m !== 'wake') assert.ok(t <= d.shift.from || t >= d.shift.to, `${a}/${b}/${c}/${wake} ${m} în tură: ${t}`); }
  }
});
test('soarele și luna', () => {
  const [r1, s1] = sun('2027-06-21', 0), [r2, s2] = sun('2026-12-21', 0);
  assert.ok(Math.abs(s1 - r1 - 936) < 8, `${s1 - r1}`); assert.ok(Math.abs(s2 - r2 - 530) < 8, `${s2 - r2}`);
  // new moon on 8 December 2026, full on 24 December 2026
  assert.ok(moon('2026-12-09') < 0.06 || moon('2026-12-09') > 0.97, `${moon('2026-12-09')}`); assert.ok(Math.abs(moon('2026-12-24') - 0.5) < 0.04, `${moon('2026-12-24')}`);
});
test('ultima cafea se mută după tură, cu nouă ore înainte de somn', () => {
  const s = { ...fresh(), shiftWork: true, shifts: { '2027-01-11': 's1', '2027-01-12': 's1', '2027-01-13': 's2', '2027-01-14': 's3', '2027-01-15': 's3' } }, at = (k: string) => hourOf({ moment: 'noon', at: null, ahead: 540, rhythm: { type: 'daily' } }, shapeOf(k, s));
  assert.equal(at('2027-01-11'), 1245 - 540); assert.equal(at('2027-01-13'), 840);
  assert.equal(at('2027-01-14'), 1320, 'noaptea cade la începutul turei');
});
test('ziua nu se închide cât ești la muncă', () => {
  const at = (id: string) => closingAt(shapeOf('2027-01-15', { ...base, shifts: id ? { '2027-01-15': id } : {} }));
  assert.deepEqual(['', 's1', 's2', 's3'].map(at), [1230, 1230, 1320, 1440 + 360]);
});
