/* The picture at the top of the first page: the person's own photo, or the sky of this very minute over three hills,
   with the sun or the moon where they stand now. */
import { light, moon, sun } from '../logic/sky.ts';
import { LACQUERS } from '../logic/themes.ts';
import { between, DAY, type DayKey } from '../logic/time.ts';
import { state } from './core.ts';

const rgb = (c: string): [number, number, number] => { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
/** The colour `t` of the way from `a` to `b`. */
export function mix(a: string, b: string, t: number): string {
  const x = rgb(a), y = rgb(b), k = Math.min(1, Math.max(0, t));
  return `#${x.map((v, i) => Math.round(v + ((y[i] ?? v) - v) * k).toString(16).padStart(2, '0')).join('')}`;
}

/** The same stars all day, other ones tomorrow. */
function stars(k: DayKey, shine: number): string {
  let seed = (between('2026-01-01', k) * 7919 + 17) % 2147483647;
  const next = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
  return Array.from({ length: 34 }, () => { const x = next() * 400, y = next() * 118, r = 0.5 + next() * 0.9, o = (0.35 + next() * 0.65) * shine; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(2)}" fill="#fff" opacity="${o.toFixed(2)}"/>`; }).join('');
}

/** Where a body stands on its arc over the hills, `t` from 0 to 1 between rising and setting. */
const arc = (t: number) => ({ x: 26 + t * 348, y: 152 - Math.sin(Math.PI * t) * 112 });

export function skyHtml(k: DayKey, minute: number): string {
  const l = LACQUERS[state.theme], m = ((minute % DAY) + DAY) % DAY, [rise, set] = sun(k, state.city), { day, gold } = light(m, [rise, set]);
  const top = mix(mix(l.night, '#0b1830', 0.3), mix('#3d74c4', l.mid, 0.22), day), low = mix(mix(mix(l.night, l.mid, 0.4), mix('#a7cdf0', l.hi, 0.14), day), mix(l.accent, '#ffb168', 0.45), gold * 0.8);
  const far = mix(mix(l.deep, l.night, 0.35), mix(low, l.mid, 0.55), 0.25 + day * 0.3), near = mix(l.deep, mix(top, l.page, 0.6), 0.2 + day * 0.15);
  let body = '';
  if (m > rise - 20 && m < set + 20) {
    const p = arc((m - rise) / Math.max(1, set - rise)), warm = mix('#fff6dc', '#ffb067', gold);
    body = `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="54" fill="url(#glow)"/><circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="11" fill="${warm}"/>`;
  } else {
    const long = rise + DAY - set, t = ((m - set + DAY) % DAY) / long, p = arc(t), phase = moon(k), r = 9;
    const dx = phase < 0.5 ? -4 * r * phase : 4 * r * (1 - phase);
    body = `<clipPath id="disc"><circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${r}"/></clipPath><circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="32" fill="url(#glow)" opacity=".5"/><circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${r}" fill="#f3f1e6"/><circle cx="${(p.x + dx).toFixed(1)}" cy="${p.y.toFixed(1)}" r="${r + 0.6}" fill="${top}" opacity=".92" clip-path="url(#disc)"/>`;
  }
  return `<svg class="sky" viewBox="0 0 400 220" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="air" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset=".78" stop-color="${low}"/></linearGradient><radialGradient id="glow"><stop offset="0" stop-color="#fff3d6" stop-opacity=".55"/><stop offset="1" stop-color="#fff3d6" stop-opacity="0"/></radialGradient></defs>
<rect width="400" height="220" fill="url(#air)"/>${day < 0.98 ? stars(k, 1 - day) : ''}${body}
<path fill="${far}" d="M0 150C60 128 110 137 160 146 220 157 262 125 330 131 370 135 390 145 400 149V220H0Z"/><path fill="${mix(far, near, 0.55)}" d="M0 172C52 158 102 160 152 170 212 182 252 157 312 160 352 162 382 170 400 176V220H0Z"/><path fill="${near}" d="M0 196C70 183 130 189 200 198 270 207 330 189 400 193V220H0Z"/></svg>`;
}

/** Good morning, good day, good evening: after the hour of the clock, not of the shift. */
export function greeting(minute: number): string {
  const h = Math.floor((((minute % DAY) + DAY) % DAY) / 60);
  return h >= 5 && h < 12 ? 'Bună dimineața' : h >= 12 && h < 18 ? 'Bună ziua' : 'Bună seara';
}
