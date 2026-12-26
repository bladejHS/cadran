/* The finger on the dial: pulled along the ring it looks at another hour of the day, a tap opens what stands there. */
import { spread } from '../logic/face.ts';
import { chores } from '../logic/habits.ts';
import { slots } from '../logic/plan.ts';
import { shapeOf } from '../logic/rhythm.ts';
import { clamp, DAY } from '../logic/time.ts';
import { state, today } from './core.ts';
import { haptic } from './dom.ts';
import { habitSheet } from './habitsheet.ts';
import { monthSheet } from './month.ts';
import { nightSheet } from './night.ts';
import { addSheet, itemSheet } from './things.ts';

interface Touch { minute: number; r: number }
/** The hour under a point of the page, and how far from the centre it is, in radii of the dial. */
function under(x: number, y: number): Touch | null {
  const box = document.getElementById('hand')?.getBoundingClientRect();
  if (!box) return null;
  const dx = x - box.left - box.width / 2, dy = box.top + box.height / 2 - y, a = ((Math.atan2(dx, dy) / (2 * Math.PI) + 0.5) * DAY + DAY) % DAY;
  // the day on the dial is the one being lived: what is before its dawn belongs to the coming night
  return { minute: a < shapeOf(today(), state).dawn ? a + DAY : a, r: Math.hypot(dx, dy) / (box.width / 2) };
}
const near = (a: number, b: number) => { const d = Math.abs(a - b) % DAY; return Math.min(d, DAY - d); };

function open({ minute, r }: Touch): void {
  const k = today(), shape = shapeOf(k, state);
  if (r > 0.55 && r < 0.655) {
    const hung = chores(k, state, shape).filter((c) => c.look !== 'skip'), at = spread(hung.map((c) => c.at));
    const best = hung.map((c, i) => ({ c, off: near(at[i] ?? c.at, minute) })).sort((a, b) => a.off - b.off)[0];
    if (best && best.off < 14) { habitSheet(best.c.habit.id); return; }
  }
  const on = slots(k, state).filter((x) => x.at !== null).map((x) => ({ x, off: x.at !== null && minute >= x.at && minute <= x.at + x.long ? 0 : Math.min(near(x.at ?? 0, minute), near((x.at ?? 0) + x.long, minute)) })).sort((a, b) => a.off - b.off)[0];
  if (on && on.off < 10) { itemSheet(on.x.item.id, k); return; }
  if (minute >= shape.bed || minute < shape.wake) { nightSheet(); return; }
  if (shape.shift && minute >= shape.shift.from && minute < shape.shift.to) { monthSheet(k); return; }
  addSheet({ day: k, at: clamp(Math.floor(minute / 15) * 15, 0, DAY - 15) });
}

/** `look` shows another minute on the dial and in the words under it; null goes back to now. */
export function bindHand(app: HTMLElement, look: (minute: number | null) => void): void {
  let from: { x: number; y: number; id: number } | null = null, pulling = false, pulled = false, last = 0, back = 0;
  const onRing = (at: Touch | null): at is Touch => at !== null && at.r >= 0.54 && at.r <= 1.06;
  const grab = (ev: PointerEvent) => {
    const t = ev.target;
    if (!(t instanceof Element) || !t.closest('#hand')) return;
    pulled = false;
    if (!onRing(under(ev.clientX, ev.clientY))) return;
    from = { x: ev.clientX, y: ev.clientY, id: ev.pointerId }; pulling = false;
  };
  const pull = (ev: PointerEvent) => {
    if (!from || ev.pointerId !== from.id) return;
    if (!pulling && Math.hypot(ev.clientX - from.x, ev.clientY - from.y) < 5) return;
    const at = under(ev.clientX, ev.clientY);
    if (!at) return;
    if (!pulling) { pulling = pulled = true; last = at.minute; window.clearTimeout(back); if (ev.target instanceof Element) ev.target.setPointerCapture(ev.pointerId); }
    const minute = Math.round(at.minute / 5) * 5;
    if (Math.floor(minute / 60) !== Math.floor(last / 60)) haptic();
    last = minute; look(minute);
  };
  const leave = () => { if (pulling) { window.clearTimeout(back); back = window.setTimeout(() => look(null), 1500); } from = null; pulling = false; };
  app.addEventListener('pointerdown', grab);
  app.addEventListener('pointermove', pull);
  app.addEventListener('pointercancel', leave);
  app.addEventListener('pointerup', leave);
  // on the click and not when the finger lifts: the click that follows would land on the sheet just opened and close it
  app.addEventListener('click', (ev) => {
    const t = ev.target, at = under(ev.clientX, ev.clientY);
    if (pulled || !(t instanceof Element) || !t.closest('#hand') || !onRing(at)) return;
    haptic(); open(at);
  });
  // once the finger pulls the hand, the page under it stays still
  app.addEventListener('touchmove', (ev) => { if (pulling && ev.cancelable) ev.preventDefault(); }, { passive: false });
}
