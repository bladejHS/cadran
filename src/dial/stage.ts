/* One dial for the whole app: every page is a place on it. The camera flies from the whole dial into one of its small
   counters, or up along its rays, and only the parts that belong to the place stay lit. It is drawn only while something
   on it changes. Without WebGL2 it answers null, and the pages stand on a plain ground. */
import { CHRONO, FLAT, MAX_ARCS, MAX_BEADS, MAX_SEGMENTS, VERTEX } from './glsl.ts';
import { FILM_LENGTH, PARTS, pose, type Pose } from './movement.ts';
import type { Lacquer } from './themes.ts';

export type ArcState = 'plan' | 'done' | 'ghost' | 'shift' | 'past';
/** A stretch of the day on the ring, in minutes from midnight; lane 0 fills the ring, 1 and 2 share it. */
export interface Arc { from: number; to: number; area: number; state: ArcState; lane: 0 | 1 | 2 }
export interface Bead { at: number; done: boolean; area: number; row: number }
export type SegmentState = 'open' | 'done' | 'small' | 'skip';
export interface Face {
  /** The minute now, and the one the hand shows when a finger moves it. */
  now: number; shown: number | null;
  sun: [number, number]; sleep: [number, number] | null; nap: [number, number] | null;
  light: (minute: number) => { day: number; gold: number };
  arcs: Arc[]; beads: Bead[]; segments: { area: number; state: SegmentState }[];
  reserve: number; moon: number;
}
/** The hour of work, in minutes: how long was asked, how much has passed. */
export interface Hour { asked: number; passed: number; area: number; running: boolean }

export type Place = 'today' | 'plan' | 'habits' | 'focus' | 'review';
export interface Spot { x: number; y: number; r: number; /** Where the page's own content begins. */ height: number }
const column = () => Math.min(innerWidth, 480);
const whole = () => Math.min((column() - 44) / 2, 192, innerHeight * 0.235);
/** Where the dial stands on the page of each place, for the camera and for what lies over it. */
export function spotOf(place: Place, safeTop: number): Spot {
  const top = safeTop + 52, x = innerWidth / 2, r = whole(), small = Math.min(column() * 0.262, 112);
  if (place === 'today' || place === 'focus') return { x, y: top + r + 2, r, height: top + r * 2 + 34 };
  if (place === 'plan') return { x, y: top - 96, r: 430, height: top + 96 };
  return { x, y: top + small + 6, r: small / COUNTER_R, height: top + small * 2 + 30 };
}

const STATE: Record<ArcState, number> = { plan: 0, done: 1, ghost: 2, shift: 3, past: 4 }, SEGMENT: Record<SegmentState, number> = { open: 0, done: 10, small: 20, skip: 30 };
const TAU = Math.PI * 2;
export const angleOf = (minute: number) => (minute / 1440 - 0.5) * TAU;
/** The centre and the size of the small counters, in radii of the dial. */
export const COUNTER = 0.372, COUNTER_R = 0.17;

const linear = (hex: string): number[] => { const n = parseInt(hex.slice(1), 16); return [16, 8, 0].map((shift) => Math.pow(((n >> shift) & 255) / 255, 2.2)); };
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const smooth = (k: number) => k * k * k * (k * (k * 6 - 15) + 10);
const out = (k: number) => 1 - Math.pow(1 - k, 4);

/** The printed numerals, as a mask the shader inks. */
function printed(size: number, hour: boolean): HTMLCanvasElement {
  const sheet = document.createElement('canvas');
  sheet.width = sheet.height = size;
  const c = sheet.getContext('2d', { willReadFrequently: true });
  if (!c) return sheet;
  c.fillStyle = '#000'; c.fillRect(0, 0, size, size);
  c.fillStyle = '#fff'; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  const unit = size / 2.08;
  for (let i = 1; i <= 12; i++) {
    const text = String(hour ? i * 5 : i * 2), main = i % 3 === 0, em = unit * (main ? (hour ? 0.118 : 0.128) : 0.104), a = hour ? (i / 12) * TAU : angleOf(i * 120);
    // two digits lying along the radius need to stand a little further from the ring
    const r = hour && (i === 3 || i === 9) ? 0.871 : main ? 0.857 : 0.861;
    c.font = `${main ? 430 : 340} ${em}px Spartan, sans-serif`;
    const x = size / 2 + Math.sin(a) * r * unit, y = size / 2 - Math.cos(a) * r * unit;
    const digits = [...text], gap = em * 0.06, wide = digits.map((d) => c.measureText(d)), high = c.measureText('0').actualBoundingBoxAscent;
    let at = x - (wide.reduce((sum, m) => sum + m.actualBoundingBoxLeft + m.actualBoundingBoxRight, 0) + (digits.length - 1) * gap) / 2;
    digits.forEach((d, j) => { const m = wide[j]; if (!m) return; c.fillText(d, at + m.actualBoundingBoxLeft, y + high / 2); at += m.actualBoundingBoxLeft + m.actualBoundingBoxRight + gap; });
  }
  return sheet;
}

interface Part { program: WebGLProgram; at: (name: string) => WebGLUniformLocation | null; sheet: WebGLTexture | null; tone: number }
interface Begun { program: WebGLProgram; f: WebGLShader | null }
/** The browser builds a program on the side; only the first question about it has to wait. */
function begin(gl: WebGL2RenderingContext, fragment: string): Begun {
  const shader = (kind: number, source: string) => { const s = gl.createShader(kind); if (s) { gl.shaderSource(s, source); gl.compileShader(s); } return s; };
  const program = gl.createProgram(), v = shader(gl.VERTEX_SHADER, VERTEX), f = shader(gl.FRAGMENT_SHADER, fragment);
  if (v && f) { gl.attachShader(program, v); gl.attachShader(program, f); gl.bindAttribLocation(program, 0, 'at'); gl.linkProgram(program); }
  return { program, f };
}
function finish(gl: WebGL2RenderingContext, { program, f }: Begun): Part | null {
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { if (!gl.isContextLost()) console.error((f && gl.getShaderInfoLog(f)) || gl.getProgramInfoLog(program)); return null; }
  const known = new Map<string, WebGLUniformLocation | null>();
  return { program, sheet: null, tone: -1, at(name) { if (!known.has(name)) known.set(name, gl.getUniformLocation(program, name)); return known.get(name) ?? null; } };
}
function programs(gl: WebGL2RenderingContext, fragments: string[]): Part[] | null {
  const ready: Part[] = [];
  for (const begun of fragments.map((fragment) => begin(gl, fragment))) { const made = finish(gl, begun); if (!made) return null; ready.push(made); }
  return ready;
}
function ink(gl: WebGL2RenderingContext, sheet: WebGLTexture | null, hour: boolean): void {
  gl.bindTexture(gl.TEXTURE_2D, sheet);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, printed(1536, hour));
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
}
function part(gl: WebGL2RenderingContext, begun: Begun, hour: boolean): Part | null {
  const made = finish(gl, begun);
  if (made) ink(gl, made.sheet = gl.createTexture(), hour);
  return made;
}

/** What the camera looks at: a point of the dial, where on the page it stands, and how large the dial is there. */
interface Camera { fx: number; fy: number; y: number; r: number; bare: number; near: number; hand: number; foot: number; fade: number }

export interface Stage {
  resize: () => void;
  go: (place: Place, still?: boolean) => void;
  face: (f: Face) => void;
  hour: (h: Hour) => void;
  /** The hand runs from midnight to now and paints the day on its way. */
  sweep: (ms: number) => void;
  gleam: () => void;
  /** The opening: the movement is put together and becomes the dial of today, with the hand at midnight. */
  film: (end: () => void) => void;
  /** A tap during the film brings it quickly to its end. */
  skip: () => void;
  /** One moment of the film, for pictures. */
  still: (t: number) => void;
  lacquer: (l: Lacquer, still?: boolean) => void;
  /** Prints the numerals again, once their letters have come. */
  reprint: () => void;
  /** For pictures and tests. */
  settle: () => void;
}

export function stage(canvas: HTMLCanvasElement, first: Lacquer, safeTop: () => number): Stage | null {
  const open = () => canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  let gl = open(), day: Part | null = null, chrono: Part | null = null, next: Begun | null = null, movement: Part[] | null = null, tone = 0;
  const build = () => {
    if (!gl) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    day = part(gl, begin(gl, FLAT), false); chrono = next = null;
  };
  const hours = () => { if (gl && !chrono) { chrono = part(gl, next ?? begin(gl, CHRONO), true); next = null; } };
  build();
  if (!gl || !day) return null;

  let place: Place = 'today', look: Record<string, number[]> = colours(first), pale = first.pale ? 1 : 0, wide = 0, high = 0, turning = false;
  let cam: Camera = { fx: 0, fy: 0, y: 0, r: 1, bare: 1, near: 0, hand: 0, foot: 0, fade: 1 }, shown: 'day' | 'chrono' = 'day';
  let face: Face | null = null, hour: Hour = { asked: 25, passed: 0, area: 0, running: false }, hand = 0, sweeping = 1500, gleaming = 0, reserve = 0, passed = 0, asked = 25;

  // ---- what moves: each motion runs on its own clock, and the dial is drawn once for all of them
  const moves = new Map<string, { from: number; ms: number; step: (k: number) => void; end?: () => void }>();
  let frame = 0;
  const tick = (now: number) => {
    frame = 0;
    for (const [name, m] of [...moves]) {
      const k = Math.min(1, Math.max(0, (now - m.from) / m.ms));
      m.step(k);
      if (k >= 1 && moves.get(name) === m) { moves.delete(name); m.end?.(); }
    }
    draw();
    if (moves.size) ask();
    // at rest there is time to build the other face, so that the way to it does not wait
    else if (gl && !chrono && !gl.isContextLost()) next ??= begin(gl, CHRONO);
  };
  const ask = () => { if (!frame) frame = requestAnimationFrame(tick); };
  const move = (name: string, ms: number, step: (k: number) => void, end?: () => void) => {
    if (ms <= 0) { moves.delete(name); step(1); end?.(); } else moves.set(name, { from: performance.now(), ms, step, ...(end ? { end } : {}) });
    ask();
  };

  // ---- the places
  const cameraAt = (p: Place): Camera => {
    const s = spotOf(p, safeTop()), foot = Math.max(0, high - s.height - 40);
    return { fx: p === 'habits' ? -COUNTER : p === 'review' ? COUNTER : 0, fy: 0, y: s.y, r: s.r, bare: p === 'plan' ? 1 : 0, near: p === 'habits' || p === 'review' ? 0.78 : 0, hand: p === 'today' || p === 'focus' ? 1 : 0, foot, fade: p === 'plan' ? 150 : p === 'today' || p === 'focus' ? 96 : 120 };
  };
  function go(to: Place, still = false): void {
    const a = { ...cam }, b = cameraAt(to), was = shown, will = to === 'focus' ? 'chrono' : 'day', swap = was !== will, inward = b.r > a.r;
    place = to;
    if (will === 'chrono') hours();
    // the point the two views have in common travels in a straight line; the size changes by equal steps
    const [px, py] = inward ? [b.fx, b.fy] : [a.fx, a.fy];
    turning = !still;
    move('camera', still ? 0 : swap ? 760 : 680, (k) => {
      const e = smooth(k), r = a.r * Math.pow(b.r / a.r, e), sx = mix((px - a.fx) * a.r, (px - b.fx) * b.r, e), sy = mix((py - a.fy) * a.r, (py - b.fy) * b.r, e);
      const bare = swap ? (k < 0.5 ? mix(a.bare, 1, smooth(Math.min(1, k * 2.1))) : mix(1, b.bare, smooth(Math.max(0, k * 2.1 - 1.1)))) : mix(a.bare, b.bare, smooth(Math.min(1, b.bare > a.bare ? k * 1.5 : Math.max(0, k * 1.6 - 0.6))));
      if (swap && k >= 0.5) shown = will;
      cam = { fx: px - sx / r, fy: py - sy / r, y: mix(a.y, b.y, e), r: swap ? r * (1 + 0.1 * Math.sin(Math.PI * k)) : r, bare, near: mix(a.near, b.near, smooth(b.near > a.near ? Math.max(0, k * 1.8 - 0.8) : Math.min(1, k * 1.8))), hand: swap ? (k < 0.5 ? a.hand : b.hand) : mix(a.hand, b.hand, smooth(b.hand > a.hand ? Math.max(0, k * 2 - 1) : Math.min(1, k * 2.4))), foot: mix(a.foot, b.foot, e), fade: mix(a.fade, b.fade, e) };
      if (k >= 1) turning = false;
    });
  }

  function draw(): void {
    const p = !scene && shown === 'chrono' ? chrono : day;
    if (!gl || !p || !face || !wide || gl.isContextLost()) return;
    // a surface in flight needs fewer pixels than one that is being looked at
    const k = Math.min(devicePixelRatio || 1, scene ? fine : turning ? 1.75 : 2.5), w = Math.round(wide * k), h = Math.round(high * k);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h);
    /** What every program is told: its colours, where the dial is, and from where it is looked at. */
    const ready = (p: Part) => {
      if (!gl) return;
      gl.useProgram(p.program);
      if (p.tone !== tone) { for (const [name, v] of Object.entries(look)) gl.uniform3fv(p.at(name), v); gl.uniform1f(p.at('uPale'), pale); p.tone = tone; }
      gl.uniform3f(p.at('uAt'), (innerWidth / 2 - cam.fx * cam.r) * k, (high - cam.y - cam.fy * cam.r) * k, cam.r * k);
      gl.uniform4f(p.at('uCam'), scene?.tilt ?? 0, scene?.yaw ?? 0, 8.5, scene?.light ?? 1);
    };
    const lamp = angleOf(hand) - 0.42 - (scene?.yaw ?? 0);
    if (scene && movement) {
      const s = scene;
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      movement.forEach((x, i) => {
        // seen from straight above, everything but the ground is hidden by the dial
        if (!gl || (i && s.tilt < 0.03)) return;
        ready(x);
        gl.uniform1f(x.at('uLight'), lamp); gl.uniform4f(x.at('uBeat'), s.turned, s.balance, s.breath, s.dark);
        gl.uniform1fv(x.at('uZ'), s.z); gl.uniform1f(x.at('uClick'), s.click[i] ?? 0);
        if (i) gl.enable(gl.BLEND); else gl.disable(gl.BLEND);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      });
      gl.enable(gl.BLEND);
    } else gl.disable(gl.BLEND);
    ready(p); gl.bindTexture(gl.TEXTURE_2D, p.sheet);
    const f = (name: string, v: number) => gl?.uniform1f(p.at(name), v), f2 = (name: string, a: number, b: number) => gl?.uniform2f(p.at(name), a, b);
    f2('uFade', cam.foot * k, (cam.foot + cam.fade) * k);
    f('uBare', cam.bare); gl.uniform3f(p.at('uNear'), cam.fx, cam.fy, cam.near); f('uHand', cam.hand); f('uGleam', gleaming);
    const { day: bright, gold } = face.light(hand);
    f('uDay', bright); f('uGold', gold);
    if (shown === 'chrono') {
      const at = (passed / 60) * TAU, laps: [number, number, number][] = [];
      // over an hour, the turns lie side by side on the ring
      const turns = Math.ceil(asked / 60 - 1e-6);
      for (let i = 0; i < turns; i++) {
        const lane = turns === 1 ? 0 : i === 0 ? 1 : 2, from = i * 60, to = Math.min(asked, from + 60), cut = Math.min(to, Math.max(from, passed));
        if (to - cut > 0.02) laps.push([(cut / 60) * TAU, (to / 60) * TAU - (to - from >= 60 ? 0.012 : 0), hour.area + lane * 100]);
        if (cut - from > 0.02) laps.push([(from / 60) * TAU, (cut / 60) * TAU, hour.area + lane * 100 + 10]);
      }
      const list = new Float32Array(MAX_ARCS * 4);
      laps.slice(0, MAX_ARCS).forEach(([from, to, code], i) => list.set([from, to, code % 10, Math.floor(code / 100) * 10 + (Math.floor(code / 10) % 10)], i * 4));
      gl.uniform1i(p.at('uArcs'), Math.min(laps.length, MAX_ARCS)); gl.uniform4fv(p.at('uArc'), list);
      f('uNow', at); f('uLight', at - 0.42); f('uSweep', 99);
    } else {
      const now = angleOf(hand), stretch = (name: string, x: [number, number] | null) => { const from = x ? angleOf(x[0]) : 1, to = x ? angleOf(x[1]) : 0; f2(name, from, x && to <= from ? to + TAU : to); };
      f('uNow', now); f('uReal', angleOf(scene ? hand : face.now)); f('uLight', lamp);
      f('uFlow', scene?.flow ?? 99); f('uBlank', scene?.blank ?? 0); f('uRim', (scene?.click[6] ?? 0) * 0.9); f2('uLift', scene?.z[6] ?? 0, scene?.z[7] ?? 0); f('uSweep', angleOf(sweeping));
      stretch('uSleep', face.sleep); stretch('uNap', face.nap); f2('uSun', angleOf(face.sun[0]), angleOf(face.sun[1]));
      const list = new Float32Array(MAX_ARCS * 4), beads = new Float32Array(MAX_BEADS * 4), segments = new Float32Array(MAX_SEGMENTS);
      face.arcs.slice(0, MAX_ARCS).forEach((a, i) => list.set([angleOf(a.from), angleOf(a.to), a.area, a.lane * 10 + STATE[a.state]], i * 4));
      face.beads.slice(0, MAX_BEADS).forEach((b, i) => beads.set([angleOf(b.at), b.done ? 1 : 0, b.area, b.row], i * 4));
      face.segments.slice(0, MAX_SEGMENTS).forEach((s, i) => { segments[i] = s.area + SEGMENT[s.state]; });
      gl.uniform1i(p.at('uArcs'), Math.min(face.arcs.length, MAX_ARCS)); gl.uniform4fv(p.at('uArc'), list);
      gl.uniform1i(p.at('uBeads'), Math.min(face.beads.length, MAX_BEADS)); gl.uniform4fv(p.at('uBead'), beads);
      gl.uniform1fv(p.at('uSegment'), segments);
      gl.uniform4f(p.at('uSub'), face.segments.filter((s) => s.state !== 'open').length, Math.min(face.segments.length, MAX_SEGMENTS), reserve, face.moon);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function resize(): void {
    const top = safeTop() + 52, before = [wide, high];
    wide = innerWidth; high = scene ? innerHeight : Math.min(innerHeight, Math.round(top + whole() * 2 + 90));
    canvas.style.width = `${wide}px`; canvas.style.height = `${high}px`;
    if (before[0] !== wide || before[1] !== high) { moves.delete('camera'); turning = false; go(place, true); }
  }
  // ---- the opening
  let scene: Pose | null = null, fine = 2, at = 0;
  const play = (t: number) => {
    const s = pose(t), end = cameraAt('today');
    at = t; scene = s;
    // first the wheels fill the screen, then the whole movement stands in the middle of it, then it lands on the page
    const far = Math.min(column() * 0.37, innerHeight * 0.172), r = mix(mix(far * 2.35, far, s.back), end.r, s.land), aim = mix(mix(-0.86, 0, s.back), 0, s.land);
    cam = { ...end, y: mix(innerHeight * 0.5 + aim * Math.sin(s.tilt) * r, end.y, s.land), r };
  };
  const run = (from: number, ms: number, end: () => void) => {
    let last = performance.now(), slow = 0;
    move('film', ms, (k) => {
      // a phone that cannot keep up gets fewer pixels rather than fewer frames
      const now = performance.now(), took = now - last; last = now;
      if (took > 26 && k > 0.06 && ++slow % 5 === 0) fine = Math.max(0.9, fine - 0.2);
      play(mix(from, FILM_LENGTH, k));
    }, () => { scene = null; for (const x of movement ?? []) gl?.deleteProgram(x.program); movement = null; hand = sweeping = 0; resize(); end(); });
  };
  let landed: () => void = () => {};
  // iOS takes the picture away from an app left in the background; it is made again on return
  canvas.addEventListener('webglcontextlost', (ev) => { ev.preventDefault(); canvas.style.visibility = 'hidden'; day = chrono = next = movement = null; });
  canvas.addEventListener('webglcontextrestored', () => { gl = open(); build(); if (place === 'focus') hours(); draw(); canvas.style.visibility = ''; });

  return {
    resize, go,
    face(f) {
      const target = f.shown ?? f.now, before = face, from = hand, first = !before;
      face = f;
      if (scene) { reserve = f.reserve; return; }
      // the short way round, so that at midnight the hand does not run back through the whole day
      const gap = ((((target - from) % 1440) + 2160) % 1440) - 720, was = reserve;
      if (first) { hand = target; reserve = f.reserve; ask(); return; }
      if (f.shown !== null && before.shown !== null) { hand = target; moves.delete('hand'); } else if (Math.abs(gap) > 0.01) move('hand', Math.abs(gap) > 3 ? 620 : 240, (k) => { hand = k >= 1 ? target : from + gap * out(k); });
      if (Math.abs(f.reserve - was) > 0.001) move('reserve', 900, (k) => { reserve = mix(was, f.reserve, out(k)); });
      ask();
    },
    hour(h) {
      const old = { asked, passed }, live = h.running && hour.running && Math.abs(h.passed - passed) < 0.2;
      hour = h;
      if (shown !== 'chrono' || live) { asked = h.asked; passed = h.passed; ask(); return; }
      if (Math.abs(h.asked - old.asked) > 0.01 || Math.abs(h.passed - old.passed) > 0.01) move('hour', Math.abs(h.asked - old.asked) > 1.5 || h.passed < old.passed ? 520 : 0, (k) => { asked = mix(old.asked, h.asked, out(k)); passed = mix(old.passed, h.passed, out(k)); });
      ask();
    },
    sweep(ms) {
      if (!face) return;
      const end = face.shown ?? face.now;
      hand = 0; sweeping = 0;
      move('hand', ms, (k) => { const e = smooth(Math.min(1, k * 1.25)); hand = end * e; sweeping = k < 0.8 ? hand : mix(end, 1500, smooth((k - 0.8) / 0.2)); if (k >= 1) sweeping = 1500; });
    },
    gleam() { move('gleam', 1100, (k) => { gleaming = Math.sin(Math.PI * Math.min(1, k)) * (1 - k * 0.4); if (k >= 1) gleaming = 0; }); },
    lacquer(l, still = false) {
      const a = look, b = colours(l), p0 = pale, p1 = l.pale ? 1 : 0;
      move('lacquer', still ? 0 : 640, (k) => { const e = smooth(k); look = Object.fromEntries(Object.entries(b).map(([name, v]) => [name, v.map((x, i) => mix(a[name]?.[i] ?? x, x, e))])); pale = mix(p0, p1, e); tone++; });
    },
    film(end) {
      if (gl && !movement) movement = programs(gl, PARTS);
      if (!movement || !face) { end(); return; }
      landed = end; moves.delete('hand'); moves.delete('camera'); turning = false; place = 'today'; shown = 'day';
      hand = sweeping = 0; fine = 2; play(0); resize();
      run(0, FILM_LENGTH * 1000, end);
    },
    skip() { if (scene) run(at, 420, landed); },
    still(t) {
      if (gl && !movement) movement = programs(gl, PARTS);
      moves.clear(); hand = sweeping = 0; fine = 2; play(t); resize(); play(t); draw();
    },
    reprint() { if (gl && day) ink(gl, day.sheet, false); if (gl && chrono) ink(gl, chrono.sheet, true); ask(); },
    settle() { for (const [, m] of [...moves]) { m.step(1); m.end?.(); } moves.clear(); draw(); },
  };
}

const colours = (l: Lacquer): Record<string, number[]> => ({
  cPage: linear(l.page), cDeep: linear(l.deep), cMid: linear(l.mid), cHi: linear(l.hi), cInk: linear(l.ink), cMetal: linear(l.metal), cHand: linear(l.hand), cAccent: linear(l.accent), cNight: linear(l.night), uArea: l.areas.flatMap(linear),
});
