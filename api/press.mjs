// The widget's button: clocks in, or clocks out if she is at work. Answers with one line for the phone to show.
import { randomUUID } from 'node:crypto';
import { allowed, configured, db, shifts, widgetKey } from './_lib.mjs';

// Always 200, so the phone shows the sentence even when something went wrong.
const say = text => new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
const mins = t => t.slice(0, 2) * 60 + +t.slice(3, 5);
const clock = t => `${+t.slice(0, 2) % 12 || 12}:${t.slice(3, 5)} ${+t.slice(0, 2) < 12 ? 'AM' : 'PM'}`;
const dur = m => { const h = Math.floor(m / 60), r = m % 60; return h && r ? `${h} h ${r} min` : h ? `${h} h` : `${r} min`; };
const NOT_SAVED = 'Not saved. Please open My hours and press the button there.';

// Opening the link, or a message app previewing it, must never clock her in.
export function GET() {
  return new Response('This link only works from the widget. In Shortcuts, set Method to POST.', { status: 405, headers: { Allow: 'POST' } });
}

export async function POST(request) {
  if (!configured()) return say(NOT_SAVED);
  let locked = false;
  try {
    if (!(await allowed(request, new URL(request.url).searchParams.get('key'), widgetKey()))) return say(NOT_SAVED);
    // Only the first press in a minute counts, so a double tap does nothing.
    const [lock, tz, flat] = await db(['SET', 'press', '1', 'NX', 'EX', 60], ['GET', 'tz'], ['HGETALL', 'shifts']);
    locked = lock === 'OK';
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz || 'America/Toronto', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date()).map(x => [x.type, x.value]));
    const today = `${p.year}-${p.month}-${p.day}`, now = `${p.hour}:${p.minute}`;
    const list = Object.entries(shifts(flat)).map(([id, s]) => ({ id, ...s })).sort((a, b) => (a.date + a.in).localeCompare(b.date + b.in));
    const T = list.filter(s => s.date === today), cur = T.filter(s => !s.out).pop();
    const done = T.reduce((a, s) => a + (s.out ? Math.max(0, mins(s.out) - mins(s.in) - (s.brk || 0)) : 0), 0);

    if (!locked || (cur && now <= cur.in))
      return say(cur ? `You’re clocked in since ${clock(cur.in)}. To clock out, wait a minute and press again.` : `You’re clocked out. ${dur(done)} today.`);

    if (cur) {
      const s = { date: cur.date, in: cur.in, out: now, brk: cur.brk || 0 };
      await db(['HSET', 'shifts', cur.id, JSON.stringify(s)], ['INCR', 'rev']);
      return say(`Clocked out at ${clock(now)}. ${dur(done + Math.max(0, mins(now) - mins(cur.in) - s.brk))} today. Nice work.`);
    }
    await db(['HSET', 'shifts', 'w' + randomUUID().slice(0, 13), JSON.stringify({ date: today, in: now, out: '', brk: 0 })], ['INCR', 'rev']);
    const old = list.some(s => !s.out && s.date < today);
    return say(`Clocked in at ${clock(now)}.${old ? ' An earlier day has no finish time. Open My hours when you can.' : ''}`);
  } catch (e) {
    console.error(e);
    if (locked) await db(['DEL', 'press']).catch(() => {});
    return say(NOT_SAVED);
  }
}
