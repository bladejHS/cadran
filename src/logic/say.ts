/* Understands a line written the way people speak: "sală mâine la 18, o oră jumate", "sun-o pe mama duminică",
   "raport pe 3 ianuarie de la 9 la 11". Whatever is recognised is taken out of the name and shown back at once. */
import { add, clamp, dateOf, DAY, isKey, keyOf, monday, weekday, type DayKey } from './time.ts';
import type { Area, Repeat } from './types.ts';

export interface Said { name: string; day: DayKey | null; at: number | null; long: number | null; repeat: Repeat | null; area: Area | null; top: boolean; /** The stretches of the text that were understood. */ marks: [number, number][] }

const PLAIN: Record<string, string> = { ă: 'a', â: 'a', î: 'i', ș: 's', ş: 's', ț: 't', ţ: 't', '–': '-', '—': '-', '’': "'" };
/** Without diacritics and capitals, letter for letter, so that places in it are places in the original. */
export const plain = (s: string) => [...s].map((c) => { const l = c.toLowerCase(); return PLAIN[l] ?? (l.length === c.length ? l : c); }).join('');

const NUMBERS: Record<string, number> = { un: 1, o: 1, doua: 2, doi: 2, trei: 3, patru: 4, cinci: 5, sase: 6, sapte: 7, opt: 8, noua: 9, zece: 10, douasprezece: 12, cincisprezece: 15, douazeci: 20, treizeci: 30, patruzeci: 40, cincizeci: 50 };
const N = `\\d{1,3}|${Object.keys(NUMBERS).join('|')}`;
const value = (w: string | undefined) => (w === undefined ? NaN : NUMBERS[w] ?? Number(w.replace(',', '.')));
const WEEK = ['luni', 'marti', 'miercuri', 'joi', 'vineri', 'sambata', 'duminica'];
const EVERY = ['lunea', 'martea', 'miercurea', 'joia', 'vinerea', 'sambetele', 'duminicile'];
const D = WEEK.join('|');
const MONTH = ['ian', 'feb', 'mar', 'apr', 'mai', 'iun', 'iul', 'aug', 'sep', 'oct', 'noi', 'dec'];
const M = 'ianuarie|februarie|martie|aprilie|mai|iunie|iulie|august|septembrie|octombrie|noiembrie|decembrie|ian|feb|mar|apr|iun|iul|aug|sept|sep|oct|nov|noi|dec';
const monthOf = (w: string) => MONTH.indexOf(w.startsWith('nov') ? 'noi' : w.slice(0, 3));

const AREA_WORDS: [Area, RegExp][] = [
  [1, /\b(sala|antren|alerg|fuga|mers|plimb|inot|bicicl|box|fotbal|tenis|yoga|stretch|flotari|tractiuni|genunchi|cardio)/],
  [3, /\b(sun(a|-o|-l|at)?|mama|tata|bunic|prieten|iubit|sotie|sot|copil|copii|frate|sora|zi de nastere|cina cu|iesire|intalnire cu|vizita)\b/],
  [2, /\b(cumpar|curat|curatenie|spal|gunoi|factur|plat(a|esc|este)|bani|chirie|banca|masina|rca|itp|service|casa|gradina|gatesc|gatit|piata|colet|acte|buletin)/],
  [4, /\b(invat|citit|citesc|carte|curs|examen|lectie|studi|repet|engleza|scris|jurnal|medit)/],
  [5, /\b(somn|dorm|odihn|relax|masaj|baie|film|pauza)/],
  [0, /\b(raport|sedinta|proiect|birou|munca|prezentare|mail|telefon de serviciu|client|dosar|tura|serviciu)/],
];
export const areaOf = (name: string): Area | null => { const t = plain(name); return AREA_WORDS.find(([, words]) => words.test(t))?.[0] ?? null; };

/** An hour said in passing: at 5 or 6 people mean the afternoon, unless they say otherwise. */
function hour(h: number, m: number, t: string, sure: boolean): number | null {
  if (h > 24 || m > 59) return null;
  if (/\b(dimineata|noaptea)\b/.test(t)) return ((h % 24) * 60 + m) % DAY;
  if (h < 12 && /\b(seara|diseara|deseara|dupa-?\s?amiaza|dupa masa)\b/.test(t)) return (h + 12) * 60 + m;
  if (h >= 1 && h <= 6 && !sure) return (h + 12) * 60 + m;
  return ((h % 24) * 60 + m) % DAY;
}

export function understand(text: string, today: DayKey): Said {
  const full = plain(text), marks: [number, number][] = [], out: Said = { name: '', day: null, at: null, long: null, repeat: null, area: null, top: false, marks };
  let t = full;
  /** Takes the first match out of what is left to read; `use` may refuse it. */
  const take = (r: RegExp, use: (m: RegExpExecArray) => boolean | void): boolean => {
    const m = r.exec(t);
    if (!m || use(m) === false) return false;
    marks.push([m.index, m.index + m[0].length]);
    t = t.slice(0, m.index) + '\u0001'.repeat(m[0].length) + t.slice(m.index + m[0].length);
    return true;
  };
  const coming = (d: number) => { const n = (d - weekday(today) + 7) % 7; return add(today, n || 7); };
  const days = (words: string) => [...new Set([...words.matchAll(new RegExp(`\\b(${D})\\b`, 'g'))].map((m) => WEEK.indexOf(m[1] ?? '')))].sort((a, b) => a - b);

  take(/(^|\s)(important|urgent|!+)(?=\s|$|[,.:])/, () => { out.top = true; });
  // --- how often
  take(/\b(in fiecare zi|zi de zi|zilnic)\b/, () => { out.repeat = { type: 'every', n: 1 }; })
    || take(/\b(in zilele lucratoare|(de )?luni\s*(-|pana)\s*vineri)\b/, () => { out.repeat = { type: 'days', days: [0, 1, 2, 3, 4] }; })
    || take(/\bin fiecare weekend\b/, () => { out.repeat = { type: 'days', days: [5, 6] }; })
    || take(new RegExp(`\\bin fiecare ((${D})((\\s*,\\s*|\\s+si\\s+)(${D}))*)\\b`), (m) => { out.repeat = { type: 'days', days: days(m[1] ?? '') }; })
    || take(new RegExp(`\\b(${D})((\\s*,\\s*|\\s+si\\s+)(${D}))+\\b`), (m) => { out.repeat = { type: 'days', days: days(m[0]) }; })
    || take(new RegExp(`\\b(${EVERY.join('|')})\\b`), (m) => { out.repeat = { type: 'days', days: [EVERY.indexOf(m[1] ?? '')] }; })
    || take(new RegExp(`\\bla (${N}) (zile|saptamani)\\b`), (m) => { const n = value(m[1]) * (m[2] === 'zile' ? 1 : 7); if (!(n >= 1 && n <= 365)) return false; out.repeat = { type: 'every', n }; })
    || take(/\b(saptamanal|in fiecare saptamana|o data pe saptamana)\b/, () => { out.repeat = { type: 'every', n: 7 }; })
    || take(/\b(lunar|in fiecare luna|o data pe luna)\b/, () => { out.repeat = { type: 'month' }; });
  // --- a date, before the hours, so that "3 ianuarie" is not three o'clock
  const dated = (d: number, m: number, y: number | null) => {
    const year = dateOf(today).getFullYear(), make = (yy: number) => `${yy}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    let k = make(y ?? year);
    if (y === null && isKey(k) && k < today) k = make(year + 1);
    if (!isKey(k)) return false;
    out.day = k;
    return true;
  };
  take(new RegExp(`\\b(pe |in |din )?(\\d{1,2})\\s+(${M})\\b\\.?(\\s+(\\d{4}))?`), (m) => dated(Number(m[2]), monthOf(m[3] ?? '') + 1, m[5] ? Number(m[5]) : null))
    || take(/\bpe (\d{1,2})[./](\d{1,2})([./](\d{2,4}))?\b/, (m) => dated(Number(m[1]), Number(m[2]), m[4] ? (m[4].length === 2 ? 2000 : 0) + Number(m[4]) : null))
    || take(/\b(\d{1,2})[./](\d{1,2})[./](\d{2,4})\b/, (m) => dated(Number(m[1]), Number(m[2]), (m[3]?.length === 2 ? 2000 : 0) + Number(m[3])));
  // --- from one hour to another
  const range = (m: RegExpExecArray): boolean => {
    const evening = /\b(seara|diseara|deseara|dupa-?\s?amiaza|dupa masa)\b/.test(full), h1 = Number(m[1]), h2 = Number(m[3]);
    if (h1 > 24 || h2 > 24 || Number(m[2] ?? 0) > 59 || Number(m[4] ?? 0) > 59) return false;
    let from = (h1 % 24) * 60 + Number(m[2] ?? 0), to = (h2 % 24) * 60 + Number(m[4] ?? 0);
    if ((evening || (h1 >= 1 && h1 <= 6 && !m[2])) && h1 < 12 && h2 <= 12 && !/\b(dimineata|noaptea)\b/.test(full)) { from += 720; to += h2 === 12 ? 0 : 720; }
    if (to <= from) to += h1 < 12 && h2 < 12 && to + 720 > from ? 720 : DAY;
    out.at = from % DAY; out.long = clamp(to - from, 5, DAY - 5);
    return true;
  };
  take(/\b(?:de la|intre|dintre)(?: ora| orele)? (\d{1,2})(?:[:.](\d\d))?\s*(?:pana la|pana|la|si|-)\s*(\d{1,2})(?:[:.](\d\d))?\b/, range) || take(/(?<![\d.,/:])(\d{1,2})(?::(\d\d))?\s?-\s?(\d{1,2})(?::(\d\d))?(?![\d.,/:])/, range);
  // --- a single hour
  if (out.at === null) {
    const said = (m: RegExpExecArray): boolean => {
      const at = hour(Number(m[1]), Number(m[2] ?? 0) + (m[3] ? 30 : m[4] ? 15 : 0), full, !!m[2]);
      if (at === null) return false;
      out.at = m[5] ? (at + DAY - 15) % DAY : at;
      return true;
    };
    take(/\b(?:de la |la |pe la |dupa )?(?:ora |orele )(\d{1,2})(?:[:.](\d\d))?(?:(\s+si jumatate|\s+jumate)|(\s+si un sfert)|(\s+fara un sfert))?\b/, said)
      || take(/\b(?:de la|pe la|la) (\d{1,2})(?:[:.](\d\d))?(?:(\s+si jumatate|\s+jumate)|(\s+si un sfert)|(\s+fara un sfert))?\b(?!\s*(?:zile|ore|min|persoane|%))/, said)
      || take(/(?<![\d.,])(\d{1,2}):(\d\d)(?!\d)/, said);
  }
  // --- how long
  if (out.long === null) {
    const lasts = (minutes: number) => { if (!(minutes >= 1 && minutes < DAY)) return false; out.long = Math.max(5, Math.round(minutes)); return true; };
    take(/\b(?:timp de |vreo )?(?:o )?(?:jumatate|jumate) de ora\b/, () => lasts(30))
      || take(/\b(?:timp de |vreo )?trei sferturi de ora\b/, () => lasts(45))
      || take(/\b(?:timp de |vreo )?un sfert de ora\b/, () => lasts(15))
      || take(new RegExp(`\\b(?:timp de |vreo )?(\\d{1,2}[.,]\\d|${N})\\s?(?:h|ore|ora)(?![a-z])(?:(\\s+si jumatate|\\s+jumate|\\s+si jumate)|\\s?(?:si\\s)?(\\d{1,2})\\s?(?:de\\s)?(?:minute|min|m)?(?![\\d:.]))?`), (m) => lasts(value(m[1]) * 60 + (m[2] ? 30 : Number(m[3] ?? 0))))
      || take(new RegExp(`\\b(?:timp de |vreo )?(${N})\\s?(?:de\\s)?(?:minute|min|')(?![a-z])`), (m) => lasts(value(m[1])));
  }
  // --- a day by its name
  if (out.day === null) {
    take(/\bpoimaine\b/, () => { out.day = add(today, 2); }) || take(/\bmaine\b/, () => { out.day = add(today, 1); }) || take(/\b(azi|astazi)\b/, () => { out.day = today; })
      || take(new RegExp(`\\bpeste (${N}) (zile|zi|saptamani|saptamana|luni|luna)\\b`), (m) => {
        const n = value(m[1]), unit = m[2] ?? '';
        if (!(n >= 1 && n <= 400)) return false;
        if (unit.startsWith('z')) out.day = add(today, n);
        else if (unit.startsWith('s')) out.day = add(today, n * 7);
        else { const d = dateOf(today), want = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n); d.setDate(Math.min(want, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); out.day = keyOf(d); }
      })
      || take(new RegExp(`\\b(${D}) (viitoare|saptamana viitoare)\\b`), (m) => { out.day = add(monday(today), 7 + WEEK.indexOf(m[1] ?? '')); })
      || take(new RegExp(`\\bsaptamana viitoare(,? (${D}))?\\b`), (m) => { out.day = add(monday(today), 7 + Math.max(0, WEEK.indexOf(m[2] ?? ''))); })
      || take(new RegExp(`\\b(?:pe |de )?(${D})(?: (?:asta|aceasta|acesta))?\\b`), (m) => { out.day = coming(WEEK.indexOf(m[1] ?? '')); })
      || take(/\b(in|la) (weekend|sfarsitul de saptamana|sfarsit de saptamana)\b/, () => { out.day = weekday(today) >= 5 ? today : add(monday(today), 5); });
  }
  // --- a part of the day, which also settles the hour when none was said
  const part = (r: RegExp, at: number, isToday = false) => take(r, () => { out.at ??= at; if (isToday) out.day ??= today; });
  part(/\b(diseara|deseara)\b/, 1140, true) || part(/\b(dis-de-dimineata|(de |in fiecare )?dimineata)\b/, 540) || part(/\b(la |de )?(pranz|amiaza)\b/, 780) || part(/\bdupa[- ]?(amiaza|masa)\b/, 960) || part(/\b(in fiecare )?seara\b/, 1140) || part(/\bnoaptea\b/, 1320);

  if (out.repeat && out.day === null) {
    if (out.repeat.type === 'days') { const list = out.repeat.days; let k = today; while (!list.includes(weekday(k))) k = add(k, 1); out.day = k; } else out.day = today;
  }
  if (out.day === null && out.at !== null) out.day = today;
  marks.sort((a, b) => a[0] - b[0]);
  let name = '', at = 0;
  for (const [from, to] of marks) { name += `${text.slice(at, from)} `; at = to; }
  name = (name + text.slice(at)).replace(/\s+/g, ' ').replace(/\s+([,.;:])/g, '$1').trim();
  const loose = /(^|\s)(la|de|pe|în|in|din|pentru|și|si|timp|ora|cam|vreo)$/i;
  let before = '';
  while (before !== name) { before = name; name = name.replace(/^[\s,.;:-]+|[\s,.;:-]+$/g, '').replace(loose, ''); }
  out.name = name.charAt(0).toLocaleUpperCase('ro') + name.slice(1);
  out.area = areaOf(name);
  return out;
}

/** How long something usually takes, before the chronograph knows better. */
export const USUAL: Record<Area, number> = { 0: 60, 1: 60, 2: 30, 3: 60, 4: 45, 5: 30 };
