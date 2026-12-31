import assert from 'node:assert/strict';
import { test } from 'node:test';
import { calendar, shiftsFrom } from './ics.ts';
import { arrange, behind, clashes, drift, falls, gaps, lanes, likely, slots } from './plan.ts';
import { byShift, notes, report } from './coach.ts';
import { begin, follow, moveTo, tap } from './acts.ts';
import { chores, dayScore, look } from './habits.ts';
import { reaches } from './rota.ts';
import { add } from './time.ts';
import { fresh, parse, THREE, written } from './store.ts';
import type { Item, State } from './types.ts';

const T = '2027-03-10';
const item = (id: string, over: Partial<Item> = {}): Item => ({ id, name: id, area: 0, day: T, at: null, long: 60, repeat: null, until: null, done: false, over: {}, resume: '', moved: 0, ...over });
const world = (...items: Item[]): State => ({ ...fresh(), born: '2027-01-01', items });

test('ce se repetă cade unde trebuie', () => {
  assert.ok(falls(item('a', { repeat: { type: 'every', n: 3 } }), '2027-03-13')); assert.ok(!falls(item('a', { repeat: { type: 'every', n: 3 } }), '2027-03-12'));
  const end = item('m', { day: '2027-01-31', repeat: { type: 'month' } }); assert.ok(falls(end, '2027-02-28')); assert.ok(!falls(end, '2027-03-30')); assert.ok(falls(end, '2027-03-31'));
  assert.ok(!falls(item('u', { repeat: { type: 'every', n: 1 }, until: '2027-03-11' }), '2027-03-12'));
  const s = world(item('r', { repeat: { type: 'every', n: 1 }, at: 600, over: { '2027-03-11': { gone: true }, '2027-03-12': { at: 700, done: true } } }));
  assert.equal(slots('2027-03-11', s).length, 0); assert.deepEqual(slots('2027-03-12', s).map((x) => [x.at, x.done]), [[700, true]]); assert.equal(slots(T, s)[0]?.done, false);
});
test('timpul liber ocolește tura și ce e deja pus', () => {
  const s = world(item('a', { at: 600, long: 60 }), item('b', { at: 630, long: 90 }));
  assert.deepEqual(gaps(T, s), [{ from: 450, to: 600 }, { from: 720, to: 1350 }]);
  s.shiftWork = true; s.shifts[T] = 's2'; assert.deepEqual(gaps(T, s), [{ from: 450, to: 600 }, { from: 720, to: 795 }], 'drumul până la muncă nu e timp liber');
  s.shifts[T] = 's3'; assert.deepEqual(gaps(T, s), [{ from: 450, to: 600 }, { from: 720, to: 1110 }, { from: 1200, to: 1275 }], 'nici puiul de somn');
});
test('așază ziua fără suprapuneri, cu cele importante întâi', () => {
  const s = world(item('x', { area: 1 }), item('y', { long: 90 }), item('z', { area: 3 }), item('w', { long: 45, area: 4 }), item('busy', { at: 540, long: 120 })); s.tops[T] = ['w'];
  const all = arrange(T, s, null); assert.equal(all.length, 4);
  for (const [i, p] of all.entries()) { const n = all[i + 1]; if (n) assert.ok(p.at + p.long + 10 <= n.at, JSON.stringify(all)); assert.ok(p.at + p.long <= 540 || p.at >= 660, JSON.stringify(p)); }
  assert.ok((all.find((p) => p.id === 'w')?.at ?? 0) < 540 + 200); assert.ok((all.find((p) => p.id === 'x')?.at ?? 0) >= 800);
  assert.ok(arrange(T, s, 1200).every((p) => p.at >= 1205)); assert.equal(arrange(T, s, 1340).length, 0);
});
test('ce a rămas din urmă se mută și ține minte de câte ori', () => {
  const s = world(item('a', { day: '2027-03-08' }), item('b', { day: '2027-03-08', done: true }), item('c', { day: null }));
  assert.deepEqual(behind(T, s).map((i) => i.id), ['a']); const a = s.items[0]; assert.ok(a); moveTo(a, '2027-03-08', T, s); assert.deepEqual([s.items[0]?.day, s.items[0]?.moved, behind(T, s).length], [T, 1, 0]);
});
test('învață cât durează lucrurile', () => {
  const s = world(...['a', 'b', 'c'].map((id) => item(id, { done: true, long: 30 }))); assert.equal(drift(s), 1);
  for (const id of ['a', 'b', 'c']) s.sessions.push({ day: T, start: 1, minutes: 45, asked: 30, item: id, habit: null, name: '', area: 0 });
  assert.equal(drift(s), 1.5); assert.equal(drift(s, 1), 1);
  // what the plan stretched by itself is still judged by the first thought, or it would unlearn what it knows
  s.items.push(item('d', { long: 45, guess: 30 })); const slot = slots(T, s).find((x) => x.item.id === 'd'); assert.ok(slot); assert.equal(likely(slot, s), 45);
});
test('ce se suprapune stă alături', () => {
  assert.deepEqual(lanes([{ from: 0, to: 60 }, { from: 30, to: 90 }, { from: 60, to: 120 }, { from: 200, to: 260 }]), [{ lane: 0, of: 2 }, { lane: 1, of: 2 }, { lane: 0, of: 2 }, { lane: 0, of: 1 }]);
});
test('calendarul iese cu alarme, iar turele intră din fișier', () => {
  const s = world(item('a', { at: 1410, long: 60, name: 'Apel, scurt; sigur' })), out = calendar(T, 3, false, s);
  assert.equal(calendar(T, 3, false, s, 1420).events, 0); assert.match(out.text, /DTSTAMP:\d{8}T\d{6}Z/);
  const w = begin('antrenament', '2027-03-01', s); assert.ok(w); const rings = (from: string, days: number) => calendar(from, days, true, { ...s, items: [] }).events;
  assert.equal(rings('2027-03-15', 14), 6, 'de trei ori pe săptămână sună de trei ori'); assert.equal(rings('2027-03-20', 2), 2, 'în weekend, amândouă zilele rămase'); (s.log['2027-03-15'] ??= {})[w.id] = { v: 1 }; assert.equal(rings('2027-03-15', 7), 2); assert.equal(rings('2027-03-17', 5), 2); s.log = {}; s.habits = [];
  begin('somn', '2027-03-01', s); assert.match(calendar('2027-03-15', 1, true, { ...s, items: [] }).text, /DTSTART:20270315T070000/, 'alarma sună la ora trezirii'); s.habits = [];
  assert.equal(out.events, 1); assert.match(out.text, /DTSTART:20270310T233000\r\nDTEND:20270311T003000/); assert.match(out.text, /SUMMARY:Apel\\, scurt\\; sigur/); assert.match(out.text, /TRIGGER:-PT10M/);
  const long = calendar(T, 1, false, world(item('l', { at: 600, name: 'Întâlnire cu învățătoarea și cu toți părinții din clasă, în sala mare de la etaj, despre excursie' }))).text;
  assert.ok(long.split('\r\n').every((x) => new TextEncoder().encode(x).length <= 75)); assert.match(long.replace(/\r\n /g, ''), /SUMMARY:Întâlnire cu învățătoarea și cu toți părinții din clasă\\, în sala mare de la etaj\\, despre excursie\r\n/); assert.ok(long.endsWith('END:VCALENDAR\r\n'));
  const file = ['BEGIN:VCALENDAR', 'BEGIN:VEVENT', 'DTSTART:20270401T220000', 'DTEND:20270402T060000', 'SUMMARY:Schimbul 3', 'END:VEVENT', 'BEGIN:VEVENT', 'DTSTART:20270402T070000', 'DTEND:20270402T190000', 'SUMMARY:Gardă', 'END:VEVENT',
    'BEGIN:VEVENT', 'DTSTART;VALUE=DATE:20270403', 'DTEND;VALUE=DATE:20270404', 'SUMMARY:Liber', 'END:VEVENT', 'BEGIN:VEVENT', 'DTSTART:20270403T100000', 'DTEND:20270403T103000', 'SUMMARY:✓ ceva', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const got = shiftsFrom(file, THREE); assert.deepEqual(got.shifts, { '2027-04-01': 's3', '2027-04-02': 'i420-1140' }); assert.equal(got.types[0]?.name, 'Gardă'); assert.deepEqual(shiftsFrom('altceva', THREE).shifts, {});
});
test('în trei schimburi, ce are oră fixă nu cade în tură sau în somn', () => {
  const gym = item('sala', { area: 1, at: 1080, long: 75, repeat: { type: 'every', n: 1 }, day: '2027-03-01' }), s = world(gym, item('proces', { at: 900, area: 0 }));
  assert.deepEqual(clashes(T, s), []); s.shiftWork = true; assert.deepEqual(clashes(T, s), []);
  s.shifts[T] = 's2'; const [c, ...rest] = clashes(T, s); assert.equal(rest.length, 0); assert.deepEqual([c?.slot.item.id, c?.why, c?.at], ['sala', 'shift', 840 - 45 - 75]);
  s.shifts[T] = 's1'; assert.deepEqual(clashes(T, s), []);
  // the day after a night is slept through until the afternoon
  s.shifts = { '2027-03-09': 's3' }; gym.at = 600; const after = clashes(T, s)[0]; assert.equal(after?.why, 'sleep'); assert.ok((after?.at ?? 0) >= 750, `${after?.at}`);
  s.shifts = { [T]: 's2' }; gym.at = 1080; const n = notes(T, 600, s).find((x) => x.id.startsWith('clash')); assert.match(n?.text ?? '', /„sala” de la 18:00 cade în tura de azi\. Ar merge la 12:00\./);
  assert.ok(follow(n?.act?.code ?? '', T, s, 600)); assert.equal(clashes(T, s).length, 0); assert.equal(slots('2027-03-11', s)[0]?.at, 1080);
});
test('în zilele de noapte ajunge varianta scurtă', () => {
  const s = world(); s.born = '2027-01-01'; s.shiftWork = true; const h = begin('pasi', '2027-01-01', s), w = begin('somn', '2027-01-01', s); assert.ok(h && w);
  for (let i = 0; i < 64; i++) { const id = ['s1', 's1', 's2', 's2', 's3', 's3', '', ''][i % 8]; if (id) s.shifts[add('2027-01-05', i)] = id; }
  const night = Object.keys(s.shifts).find((k) => s.shifts[k] === 's3') ?? '', free = '2027-01-11'; assert.deepEqual(chores(night, s).map((c) => [c.habit.seed, c.easy]), [['somn', false], ['pasi', true]]); assert.ok(chores(free, s).every((c) => !c.easy));
  assert.equal(tap(h, night, s), true); assert.equal(look(h, night, s), 'small'); assert.equal(tap(h, night, s), false); assert.equal(look(h, night, s), 'open'); tap(h, free, s); assert.equal(look(h, free, s), 'done');
  s.easy = []; for (let k = '2027-01-05'; k < T; k = add(k, 1)) if (s.shifts[k] !== 's3') { tap(h, k, s); s.log[k] = { ...s.log[k], [w.id]: { v: 1 } }; }
  const shares = byShift(T, s); assert.deepEqual(shares.map((x) => x.name), ['Schimbul 1', 'Schimbul 2', 'Schimbul 3', 'Zi liberă']); assert.ok((shares[2]?.done ?? 9) < 2, JSON.stringify(shares)); assert.equal(dayScore(free, s).done, 1);
  const tip = report('2027-03-03', T, s).next[0]; assert.equal(tip?.act?.code, 'easy:s3'); assert.ok(follow(tip?.act?.code ?? '', T, s, 600)); assert.deepEqual(s.easy, ['s3']);
});
test('somnul scurt se spune doar când e între două ture', () => {
  const s = world(), said = (k: string) => notes(k, 900, s).find((n) => n.id.startsWith('sleep'))?.text; s.shiftWork = true;
  s.shifts = { [T]: 's2', '2027-03-11': 's1' }; assert.match(said(T) ?? '', /^Între ture ai loc de cel mult 5 h 45 min de somn\. Culcă-te la 23:00/);
  s.shifts = { [T]: 's3' }; assert.equal(said(T), undefined, 'după ultima noapte somnul e scurt cu intenție');
});
test('un lucru important care se repetă e numărat în ziua lui', () => {
  const s = world(item('r', { repeat: { type: 'every', n: 1 }, over: { [T]: { done: true } } }), item('o')); s.tops[T] = ['r', 'o'];
  assert.deepEqual(report(T, T, s).tops, { done: 1, set: 2 });
});
test('sfârșitul turelor se spune din timp', () => {
  const s = world(), said = (k: string) => notes(k, 600, s).find((n) => n.id.startsWith('shifts')); assert.equal(said(T), undefined);
  s.shiftWork = true; assert.equal(said(T)?.id, 'shifts:none'); assert.equal(said(T)?.act?.code, 'month');
  const order = ['s1', 's1', 's2', 's2', 's3', 's3', '', '']; for (let i = 0; i < 14; i++) { const id = order[i % 8]; if (id) s.shifts[add('2027-03-01', i)] = id; }
  assert.equal(said('2027-03-11'), undefined); assert.match(said('2027-03-12')?.text ?? '', /^Turele sunt puse doar până poimâine\. Rotația se vede deja/); assert.match(said('2027-03-15')?.text ?? '', /s-au terminat ieri\./); assert.match(said('2027-03-18')?.text ?? '', /s-au terminat pe 14 martie\./);
  assert.ok(reaches('2027-03-14', s)); assert.ok(!reaches('2027-03-15', s)); assert.ok(follow('rota', '2027-03-12', s, 600)); assert.equal(s.shifts['2027-03-17'], 's1'); assert.equal(s.shifts['2027-03-15'], undefined); assert.equal(said('2027-03-12'), undefined);
  s.shifts = { [T]: 's1' }; assert.equal(said(T)?.act?.code, 'month'); assert.equal(follow('rota', T, s, 600), false);
});
test('copia datelor se cere o dată pe lună', () => {
  const s = world(), said = (k: string) => notes(k, 600, s).find((n) => n.id === 'copy')?.text; s.born = '2027-02-10';
  assert.equal(said('2027-03-11'), undefined); assert.match(said('2027-03-12') ?? '', /^Nu ai făcut încă/); s.said['copied'] = '2027-03-12'; assert.equal(said('2027-04-10'), undefined); assert.match(said('2027-04-11') ?? '', /^Ultima copie a datelor e din 12 martie/);
});

test('programările sună cât ai ales înainte, iar abonamentul ține minte', () => {
  const s = world(item('dr', { day: '2027-05-20', at: 600, long: 30, name: 'Dentist', remind: 1440 }), item('x', { at: 700, remind: null }), item('z', { at: 800, remind: 30 }));
  const out = calendar(T, 180, false, s).text;
  assert.match(out, /DTSTART:20270520T100000[\s\S]*?TRIGGER:-PT1440M/, 'cu o zi înainte, chiar la două luni distanță');
  assert.match(out, /SUMMARY:x\r\nEND:VEVENT/, 'fără alarmă');
  assert.match(out, /TRIGGER:-PT30M/);
  assert.match(out, /REFRESH-INTERVAL;VALUE=DURATION:PT15M/);
  begin('somn', '2027-03-01', s);
  const habitsIn = (k: number) => calendar('2027-03-15', 60, true, { ...s, items: [] }, 0, k).events;
  assert.equal(habitsIn(14), 14, 'obiceiurile doar pe două săptămâni'); assert.equal(habitsIn(3), 3);
  const back = parse(written({ ...s, cal: { key: 'abcdefghijkmnpqrstuvwxyz', habits: true } }));
  assert.deepEqual(back?.cal, { key: 'abcdefghijkmnpqrstuvwxyz', habits: true });
  assert.equal(back?.items.find((i) => i.id === 'dr')?.remind, 1440); assert.equal(back?.items.find((i) => i.id === 'x')?.remind, null); assert.equal(back?.items.find((i) => i.id === 'a')?.remind, undefined);
  assert.equal(parse(written({ ...s, cal: { key: 'scurt', habits: false } }))?.cal, undefined, 'un cod stricat nu intră');
});
