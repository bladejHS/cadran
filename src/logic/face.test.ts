import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addItem, begin, tick } from './acts.ts';
import { faceOf, spread } from './face.ts';
import { fresh } from './store.ts';
import type { State } from './types.ts';

const T = '2027-03-10';
const world = (): State => ({ ...fresh(), born: '2027-03-01' });

test('mărgelele de la aceeași oră stau una lângă alta', () => {
  assert.deepEqual(spread([600, 600, 600]), [585, 600, 615]); assert.deepEqual(spread([600, 900]), [600, 900]); assert.deepEqual(spread([]), []);
  const many = spread([600, 605, 610, 640, 650, 1200]).slice().sort((a, b) => a - b);
  for (const [i, x] of many.entries()) { const n = many[i + 1]; if (n !== undefined) assert.ok(n - x >= 14.99, many.join()); }
});
test('somnul de pe cadran e cel care vine', () => {
  const s = world(); assert.deepEqual(faceOf(T, 600, s).sleep, [1380, 1860]); assert.deepEqual(faceOf(T, 300, s).sleep, [-60, 420]); assert.deepEqual(faceOf(T, 1400, s).sleep, [1380, 1860]);
  s.shiftWork = true; s.shifts[T] = 's3';
  // the morning before a night shift: the sleep of tomorrow is still behind the hand
  assert.equal(faceOf(T, 425, s).sleep?.[1], 1865); assert.deepEqual(faceOf(T, 1300, s).sleep, [1860, 2160]); assert.deepEqual(faceOf(T, 1300, s).nap, [1110, 1200]);
  assert.equal(faceOf(T, 1300, s).arcs[0]?.state, 'shift');
});
test('ce e făcut, ce a trecut și ce urmează', () => {
  const s = world(), h = begin('citit', '2027-03-01', s); assert.ok(h);
  addItem({ name: 'a', area: 0, day: T, at: 500, long: 60, repeat: null }, false, s); addItem({ name: 'b', area: 1, day: T, at: 700, long: 60, repeat: null }, false, s); addItem({ name: 'c', area: 2, day: T, at: 720, long: 60, repeat: null }, false, s);
  const f = faceOf(T, 600, s, null, [{ id: 'x', at: 900, long: 30 }]); assert.deepEqual(f.arcs.map((a) => [a.state, a.lane]), [['past', 0], ['plan', 1], ['plan', 2], ['ghost', 0]]);
  assert.deepEqual([f.beads.length, f.segments], [1, [{ area: 4, state: 'open' }]]); tick(h, T, s); assert.equal(faceOf(T, 600, s).segments[0]?.state, 'done'); assert.equal(faceOf(T, 600, s).beads[0]?.done, true);
});
