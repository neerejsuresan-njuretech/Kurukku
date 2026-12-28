// Small helpers shared by the Worker's parts.
import C from './config.js';

export const DAY = 86400, now = () => Math.floor(Date.now() / 1000);
export const today = () => new Date(Date.now() + 19800e3).toISOString().slice(0, 10); // days are counted in Indian time
const enc = new TextEncoder();
export const digest = s => crypto.subtle.digest('SHA-256', enc.encode(s));
export const sha = async s => [...new Uint8Array(await digest(s))].map(b => b.toString(16).padStart(2, '0')).join('');
export const same = async (a, b) => crypto.subtle.timingSafeEqual(await digest(a), await digest(b));
export const random = (n, set) => { let s = ''; while (s.length < n) for (const b of crypto.getRandomValues(new Uint8Array(n * 2))) if (b < 256 - 256 % set.length && s.length < n) s += set[b % set.length]; return s; };
export const LONG = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

export const json = (o, status = 200, more) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...more } });
export const fail = (error, status = 400) => json({ error }, status);

export const NAME = /^[a-z0-9\u0d00-\u0d7f][a-z0-9_\-\u0d00-\u0d7f\u200c\u200d]{2,39}$/;
export const clean = s => String(s ?? '').trim().normalize('NFC').toLowerCase();
export const shown = l => ({ code: l.code, short: `https://${C.short}/${l.code}`, url: l.url, created: l.created, expires: l.expires, state: l.state });

export async function visitor(env, req) { // the same for one network for one day, and unreadable afterwards
  const ip = req.headers.get('cf-connecting-ip') || '', day = Math.floor(now() / DAY);
  const [, , r] = await env.DB.batch([
    env.DB.prepare('INSERT OR IGNORE INTO salt (day, v) VALUES (?, ?)').bind(day, random(32, LONG)),
    env.DB.prepare('DELETE FROM salt WHERE day < ?').bind(day),
    env.DB.prepare('SELECT v FROM salt WHERE day = ?').bind(day),
  ]);
  return (await sha(r.results[0].v + (ip.includes(':') ? ip.split(':').slice(0, 4).join(':') : ip))).slice(0, 32);
}
export async function tooMany(env, who, what, max) {
  const hour = Math.floor(now() / 3600);
  const [r] = await env.DB.batch([
    env.DB.prepare('INSERT INTO used (who, hour, n) VALUES (?, ?, 1) ON CONFLICT (who, hour) DO UPDATE SET n = n + 1 RETURNING n').bind(what + who, hour),
    env.DB.prepare('DELETE FROM used WHERE hour < ?').bind(hour - 24),
  ]);
  return r.results[0].n > max;
}
