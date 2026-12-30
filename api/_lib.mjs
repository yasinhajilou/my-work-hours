// Shared by the two functions. Files that start with _ do not become pages.
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

const env = process.env;
const url = () => env.KV_REST_API_URL || env.UPSTASH_REDIS_REST_URL;
const token = () => env.KV_REST_API_TOKEN || env.UPSTASH_REDIS_REST_TOKEN;
export const code = () => (env.HOURS_CODE || '').trim();
export const configured = () => Boolean(url() && token() && code().length >= 10);

// Runs commands in one transaction and returns their results in order.
export async function db(...commands) {
  const res = await fetch(url().replace(/\/$/, '') + '/multi-exec', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(commands),
    signal: AbortSignal.timeout(8000),
  });
  const out = await res.json();
  if (!Array.isArray(out)) throw new Error(out.error || 'Database error');
  return out.map(r => { if (r.error) throw new Error(r.error); return r.result; });
}

const sha = s => createHash('sha256').update(String(s)).digest();
const same = (a, b) => timingSafeEqual(sha(a), sha(b));

// The widget gets its own key. It can clock in and out but cannot read or change the hours.
export const widgetKey = () => createHmac('sha256', code()).update('widget').digest('hex').slice(0, 40);

// Checks a secret, and blocks an address for an hour after 20 wrong tries.
export async function allowed(request, given, wanted) {
  const ip = request.headers.get('x-real-ip') || 'unknown', key = 'wrong:' + ip;
  const [wrong] = await db(['GET', key]);
  if (Number(wrong) >= 20) return false;
  if (typeof given === 'string' && same(given.trim(), wanted)) return true;
  await db(['INCR', key], ['EXPIRE', key, 3600]);
  return false;
}

const time = /^([01]\d|2[0-3]):[0-5]\d$/;
export const valid = s => Boolean(s) && /^\d{4}-\d\d-\d\d$/.test(s.date) && time.test(s.in) && (!s.out || time.test(s.out));
export const clean = s => ({ date: s.date, in: s.in, out: s.out || '', brk: Math.max(0, Number(s.brk) || 0) });

// HGETALL answers with [id, json, id, json, ...]
export function shifts(flat) {
  const all = {};
  for (let i = 0; i < (flat || []).length; i += 2) all[flat[i]] = JSON.parse(flat[i + 1]);
  return all;
}
