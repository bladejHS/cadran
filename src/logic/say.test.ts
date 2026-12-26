import assert from 'node:assert/strict';
import { test } from 'node:test';
import { understand } from './say.ts';

// a Friday
const T = '2027-01-15';
const s = (text: string) => { const x = understand(text, T); return { n: x.name, d: x.day, at: x.at, l: x.long, r: x.repeat, a: x.area, top: x.top }; };
const is = (text: string, want: Partial<ReturnType<typeof s>>) => { const got = s(text); for (const [k, v] of Object.entries(want)) assert.deepEqual(Object.entries(got).find(([x]) => x === k)?.[1], v, `${text}: ${k} = ${JSON.stringify(got)}`); };

test('zile, ore și durate', () => {
  is('sală mâine la 18, o oră jumate', { n: 'Sală', d: '2027-01-16', at: 1080, l: 90, a: 1 });
  is('Sală maine la 18:30 1h', { n: 'Sală', d: '2027-01-16', at: 1110, l: 60 });
  is('sun-o pe mama duminică', { n: 'Sun-o pe mama', d: '2027-01-17', at: null, a: 3 });
  is('raport pe 3 ianuarie de la 9 la 11', { n: 'Raport', d: '2028-01-03', at: 540, l: 120, a: 0 });
  is('dentist 20 ianuarie 2027 ora 10', { n: 'Dentist', d: '2027-01-20', at: 600 });
  is('Cumpără lapte', { n: 'Cumpără lapte', d: null, at: null, l: null, a: 2 });
  is('învățat 2 ore și 15 minute poimâine', { n: 'Învățat', d: '2027-01-17', l: 135, a: 4 });
  is('întâlnire cu Ana vineri la 8 seara', { n: 'Întâlnire cu Ana', d: '2027-01-22', at: 1200, a: 3 });
  is('film diseară', { n: 'Film', d: T, at: 1140 });
  is('alergat luni dimineața', { n: 'Alergat', d: '2027-01-18', at: 540, a: 1 });
  is('ITP peste 2 săptămâni', { n: 'ITP', d: '2027-01-29' });
  is('ședință 14:15 jumătate de oră', { n: 'Ședință', at: 855, l: 30, d: T });
  is('curs 9-11 marți', { n: 'Curs', d: '2027-01-19', at: 540, l: 120 });
  is('masaj săptămâna viitoare', { d: '2027-01-18', a: 5 });
  is('plată RCA 28.02.2027', { d: '2027-02-28', a: 2 });
  is('plată RCA pe 28.02', { d: '2027-02-28' });
  is('cafea la 5', { at: 1020 });
  is('plecare la 5 dimineața', { at: 300, n: 'Plecare' });
  is('tren la 5:40', { at: 340 });
  is('apel la 10 fără un sfert', { at: 585 });
  is('apel la 7 și jumătate', { at: 450 });
  is('cină de la 7 la 9 seara', { n: 'Cină', at: 1140, l: 120 });
  is('tură de la 22 la 6', { at: 1320, l: 480 });
  is('citit 25 de minute', { n: 'Citit', l: 25 });
  is('citit 1h30', { l: 90 });
  is('mers 1,5 ore', { l: 90 });
});
test('ce se repetă', () => {
  is('gunoiul în fiecare luni și joi la 19', { n: 'Gunoiul', r: { type: 'days', days: [0, 3] }, d: '2027-01-18', at: 1140 });
  is('engleză zilnic 20 min', { n: 'Engleză', r: { type: 'every', n: 1 }, d: T, l: 20 });
  is('sală luni, miercuri și vineri la 17', { n: 'Sală', r: { type: 'days', days: [0, 2, 4] }, d: T, at: 1020 });
  is('chirie lunar pe 5 februarie', { n: 'Chirie', r: { type: 'month' }, d: '2027-02-05' });
  is('ud florile la 3 zile', { n: 'Ud florile', r: { type: 'every', n: 3 }, d: T });
  is('raport în zilele lucrătoare la 8', { r: { type: 'days', days: [0, 1, 2, 3, 4] }, at: 480 });
  is('joia curățenie', { n: 'Curățenie', r: { type: 'days', days: [3] }, d: '2027-01-21' });
});
test('numele rămâne întreg', () => {
  is('Predă lucrarea la profesor', { n: 'Predă lucrarea la profesor', at: null, d: null });
  is('important: plătește factura mâine', { top: true, d: '2027-01-16', n: 'Plătește factura' });
  is('Citește capitolul 12', { n: 'Citește capitolul 12', at: null, l: null });
  is('Cumpără 2 kg de mere', { n: 'Cumpără 2 kg de mere' });
  is('Cumpără 3 becuri', { n: 'Cumpără 3 becuri' });
  is('la 18', { n: '', at: 1080, d: T });
  is('', { n: '', d: null });
  is('32 ianuarie petrecere', { d: null });
});
