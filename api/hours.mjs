// The app sends its changes here and gets every saved time back.
import { allowed, clean, code, configured, db, shifts, valid, widgetKey } from './_lib.mjs';

const json = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

export function GET() {
  return json({ on: configured() });
}

export async function POST(request) {
  if (!configured()) return json({ error: 'off' }, 501);
  const body = await request.json().catch(() => null);
  if (!body) return json({ error: 'bad' }, 400);
  try {
    if (!(await allowed(request, body.code, code()))) return json({ error: 'code' }, 401);
    const todo = [];
    for (const [id, s] of Object.entries(body.changes || {})) {
      if (!id || id.length > 64) continue;
      if (s === null) todo.push(['HDEL', 'shifts', id]);
      else if (valid(s)) todo.push(['HSET', 'shifts', id, JSON.stringify(clean(s))]);
    }
    if (todo.length) todo.push(['INCR', 'rev']);
    try { new Intl.DateTimeFormat('en', { timeZone: body.tz }); if (body.tz) todo.push(['SET', 'tz', body.tz]); } catch {}
    const out = await db(...todo, ['GET', 'rev'], ['HGETALL', 'shifts']);
    const link = `${new URL(request.url).origin}/api/press?key=${widgetKey()}`;
    return json({ rev: Number(out.at(-2)) || 0, shifts: shifts(out.at(-1)), link });
  } catch (e) {
    console.error(e);
    return json({ error: 'database' }, 503);
  }
}
