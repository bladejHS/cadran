/* The calendar the phone subscribes to. A home-screen app cannot ring, the phone's Calendar can: after every change the plan
   goes up under a secret code, and Calendar fetches it from there by itself. No account, no e-mail: whoever has the code
   sees the calendar, so the code stays in this app and in the phone's Calendar. */
import { calendar } from '../logic/ics.ts';
import { state, today } from './core.ts';

const HOST = 'djbxltgdxaxvuvxdaivx.supabase.co';
const PUBLIC_KEY = 'sb_publishable_xBN03Tq9_tLZy2hNtgkEUA_jtDF0wr8';
const SENT = 'cadran:cal-sent';
/** Appointments can be far ahead; habits ring only for the next two weeks, or the file grows past what is fetched. */
const DAYS_AHEAD = 180, HABIT_DAYS = 14;

/** 24 letters and digits that cannot be confused (no 0/o, 1/l): about 120 bits. */
export function newKey(): string {
  const abc = 'abcdefghijkmnpqrstuvwxyz23456789', bytes = crypto.getRandomValues(new Uint8Array(24));
  return Array.from(bytes, (b) => abc[b % 32] ?? 'a').join('');
}
export const feedUrl = (key: string) => `webcal://${HOST}/functions/v1/cadran-cal?k=${key}`;

export function lastSent(): number { try { return Number(localStorage.getItem(SENT)) || 0; } catch { return 0; } }

let timer = 0, running: Promise<boolean> | null = null, again = false;
const EMPTY = 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Cadran//RO\r\nX-WR-CALNAME:Cadran\r\nEND:VCALENDAR\r\n';
const put = (key: string, text: string) => fetch(`https://${HOST}/rest/v1/rpc/cadran_cal_put`, {
  method: 'POST',
  headers: { apikey: PUBLIC_KEY, Authorization: `Bearer ${PUBLIC_KEY}`, 'Content-Type': 'application/json' },
  body: JSON.stringify({ p_key: key, p_ics: text }),
});
/** Leaves the subscribed calendar empty, so its alarms go away from the phone at the next fetch. */
export async function clearRemote(): Promise<boolean> {
  if (!state.cal) return true;
  try { return (await put(state.cal.key, EMPTY)).ok; } catch { return false; }
}
/** Sends the plan now; true when it got there. */
export async function sendNow(): Promise<boolean> {
  if (!state.cal) return false;
  if (running) { again = true; return running; }
  const { key, habits } = state.cal;
  running = (async () => {
    try {
      const { text } = calendar(today(), DAYS_AHEAD, habits, state, 0, HABIT_DAYS);
      const r = await put(key, text);
      if (!r.ok) return false;
      try { localStorage.setItem(SENT, String(Date.now())); } catch { /* the next send writes it */ }
      return true;
    } catch {
      return false;
    } finally {
      running = null;
      if (again) { again = false; soon(); }
    }
  })();
  return running;
}
/** After a change: a few quiet seconds first, so that ten taps make one send. */
export function soon(): void {
  if (!state.cal) return;
  window.clearTimeout(timer);
  timer = window.setTimeout(() => { void sendNow(); }, 2500);
}
/** On opening and on coming back: the window of days moves on even when nothing changed. */
export function refresh(): void {
  if (state.cal && Date.now() - lastSent() > 3 * 3600e3) void sendNow();
}
