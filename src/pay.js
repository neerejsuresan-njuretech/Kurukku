// Ad-free clicks. Buyers pay on a Razorpay payment page; Razorpay then tells this Worker. No Razorpay keys are kept here.
import C from './config.js';
import { fail, json, now } from './base.js';
import { mailOn } from './mail.js';

export const payOn = env => !!(C.adFree.page && env.RAZORPAY_WEBHOOK_SECRET && mailOn(env)); // clicks belong to an account, so signing in has to work too
export const left = u => Math.max(0, u.bought - u.used);
export const ours = url => { const h = new URL(url).hostname; return h === C.house.domain || h.endsWith('.' + C.house.domain); }; // links to the group's own sites never show ads

export const spend = async (env, owner) => !!owner && !!await env.DB.prepare('UPDATE users SET used = used + 1 WHERE id = ? AND used < bought RETURNING used').bind(owner).first();

export async function told(env, req) { // called after each payment or refund on the Razorpay account. Payments for other pages are ignored.
  if (!env.RAZORPAY_WEBHOOK_SECRET) return fail('Not set up.', 503);
  const body = await req.text(), sig = req.headers.get('x-razorpay-signature') || '', enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(env.RAZORPAY_WEBHOOK_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
  if (!/^[0-9a-f]{64}$/i.test(sig) || !await crypto.subtle.verify('HMAC', key, Uint8Array.from(sig.match(/../g), x => parseInt(x, 16)), enc.encode(body))) return fail('Not from Razorpay.', 401);
  let e; try { e = JSON.parse(body); } catch { return fail('Not readable.'); }
  const p = e?.payload?.payment?.entity; if (!p?.id || !/^(payment\.captured|order\.paid|refund\.(created|processed))$/.test(e.event)) return json({ ok: 'ignored' });
  const notes = Object.fromEntries(Object.entries(p.notes || {}).map(([k, v]) => [k.toLowerCase().replace(/[^a-z]/g, ''), String(v)]));
  if (!('kurukkucode' in notes)) return json({ ok: 'not kurukku' });
  if (p.currency !== 'INR' || !(p.status === 'captured' || p.status === 'refunded')) return json({ ok: 'not paid' });
  const user = notes.kurukkucode.trim().toUpperCase(), clicks = Math.max(0, Math.floor(p.amount / 100) - Math.ceil((p.amount_refunded || 0) / 100)) * C.adFree.clicks;
  await env.DB.batch([ // told twice, counted once. A refund can only lower a payment's clicks.
    env.DB.prepare('INSERT INTO pay (payment, user, clicks, at) VALUES (?1, ?2, ?3, ?4) ON CONFLICT (payment) DO UPDATE SET clicks = MIN(clicks, ?3)').bind(p.id, user, clicks, now()),
    env.DB.prepare('UPDATE users SET bought = (SELECT COALESCE(SUM(clicks), 0) FROM pay WHERE user = users.id) WHERE id = (SELECT user FROM pay WHERE payment = ?)').bind(p.id),
  ]);
  if (!await env.DB.prepare('SELECT 1 FROM users WHERE id = ?').bind(user).first()) console.error(JSON.stringify({ message: 'paid with an unknown Kurukku code', payment: p.id }));
  return json({ ok: 'counted' });
}
