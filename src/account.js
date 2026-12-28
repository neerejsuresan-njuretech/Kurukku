// Signing in with a code sent by email, the profile, and the list of links an account holds.
import C from './config.js';
import { mailOn, send } from './mail.js';
import { left } from './pay.js';
import { DAY, LONG, clean, fail, json, now, random, same, sha, shown, today, tooMany, visitor, NAME } from './base.js';

const EMAIL = /^[a-z0-9!#$%&'*+/=?^_`{|}~.-]{1,64}@(?=.{4,190}$)(?:[a-z0-9-]+\.)+[a-z]{2,24}$/;
const cookieName = env => env.DEV ? 'kurukku' : '__Host-kurukku'; // __Host- ties the cookie to this one address, so no other site of the group can read or set it
const cookie = (env, value, age) => ({ 'set-cookie': `${cookieName(env)}=${value}; Path=/; Max-Age=${age}; HttpOnly; SameSite=Lax${env.DEV ? '' : '; Secure'}` });
const token = (env, req) => (req.headers.get('cookie') || '').split(/;\s*/).find(c => c.startsWith(cookieName(env) + '='))?.split('=')[1] || '';

export async function session(env, req) {
  const t = token(env, req); if (!/^[A-Za-z0-9]{40}$/.test(t)) return null;
  return env.DB.prepare('SELECT u.id, u.email, u.name, u.created, u.bought, u.used, s.id AS here FROM sessions s JOIN users u ON u.id = s.user WHERE s.id = ? AND s.expires > ?').bind(await sha(t), now()).first();
}

export async function login(env, req, b) {
  if (!mailOn(env)) return fail('Signing in is not switched on yet.', 503);
  const email = String(b.email || '').trim().toLowerCase(); if (!EMAIL.test(email)) return fail('That email address does not look right. Check it and try again.');
  const old = await env.DB.prepare('SELECT sent FROM codes WHERE email = ?').bind(email).first();
  if (old && now() - old.sent < 45) return fail('A code was sent just now. Give it a minute to arrive, and look in spam too.', 429);
  if (await tooMany(env, await visitor(env, req), 'l', 10) || await tooMany(env, (await sha(email)).slice(0, 32), 'm', 5)) return fail('Too many codes were asked for. Try again in an hour.', 429);
  await tooMany(env, '', 'mail', 0); // counts it
  if ((await env.DB.prepare("SELECT SUM(n) AS n FROM used WHERE who = 'mail'").first()).n > C.mailsPerDay) return fail('Kurukku has sent all the sign-in emails it can today. Try again tomorrow.', 429);
  const code = random(6, '0123456789'), t = now();
  await env.DB.batch([
    env.DB.prepare('DELETE FROM codes WHERE expires < ?').bind(t),
    env.DB.prepare('INSERT INTO codes (email, hash, tries, sent, expires) VALUES (?1, ?2, 0, ?3, ?4) ON CONFLICT (email) DO UPDATE SET hash = ?2, tries = 0, sent = ?3, expires = ?4').bind(email, await sha(email + ':' + code), t, t + 600),
  ]);
  try {
    await send(env, email, `${code} is your Kurukku sign-in code`, `Your sign-in code for Kurukku is ${code}\n\nEnter it at https://${C.main}/account within 10 minutes.\n\nNobody from ${C.group} will ever ask you for this code. If you did not try to sign in, ignore this email and nothing will happen.\n\nKurukku, by ${C.group}\nhttps://${C.main}\n`);
  } catch (e) {
    console.error(JSON.stringify({ message: 'sign-in email failed', error: String(e?.message || e) }));
    await env.DB.prepare('DELETE FROM codes WHERE email = ?').bind(email).run();
    return fail('The email could not be sent. Check the address, or try again in a few minutes.', 502);
  }
  return json({ ok: true, email });
}

const device = ua => { // "Chrome on Android"
  const of = list => list.find(([, re]) => re.test(ua))?.[0];
  return `${of([['Edge', /Edg/], ['Opera', /OPR|Opera/], ['Samsung Internet', /SamsungBrowser/], ['Firefox', /Firefox|FxiOS/], ['Chrome', /Chrome|CriOS/], ['Safari', /Safari/]]) || 'A browser'} on ${of([['iPhone', /iPhone/], ['iPad', /iPad/], ['Android', /Android/], ['Windows', /Windows/], ['Mac', /Mac OS/], ['Linux', /Linux/]]) || 'a device'}`;
};

export async function verify(env, req, b) {
  const email = String(b.email || '').trim().toLowerCase(), code = String(b.code || '').replace(/\D/g, ''); if (code.length !== 6) return fail('Enter the 6 digits from the email.');
  if (await tooMany(env, await visitor(env, req), 'v', 30)) return fail('Too many tries. Wait an hour.', 429);
  const row = await env.DB.prepare('UPDATE codes SET tries = tries + 1 WHERE email = ? AND expires > ? AND tries < 5 RETURNING hash').bind(email, now()).first();
  if (!row) return fail('That code no longer works. Ask for a new one.', 410);
  if (!await same(row.hash, await sha(email + ':' + code))) return fail('That code is wrong. Check the newest email.', 403);
  const t = now(), secret = random(40, LONG);
  const used = await env.DB.prepare('DELETE FROM codes WHERE email = ? AND hash = ? RETURNING email').bind(email, row.hash).first(); if (!used) return fail('That code no longer works. Ask for a new one.', 410);
  await env.DB.batch([
    env.DB.prepare("INSERT INTO users (id, email, name, created) VALUES (?, ?, '', ?) ON CONFLICT (email) DO NOTHING").bind(random(14, 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'), email, t),
    env.DB.prepare('DELETE FROM sessions WHERE expires < ?').bind(t),
    env.DB.prepare('INSERT INTO sessions (id, user, device, created, expires) SELECT ?, id, ?, ?, ? FROM users WHERE email = ?').bind(await sha(secret), device(req.headers.get('user-agent') || ''), t, t + C.signedInDays * DAY, email),
  ]);
  return json({ ok: true }, 200, cookie(env, secret, C.signedInDays * DAY));
}

export async function logout(env, user, b) { // b.which: "others" keeps this device signed in
  if (b.which === 'others') { await env.DB.prepare('DELETE FROM sessions WHERE user = ? AND id <> ?').bind(user.id, user.here).run(); return json({ ok: true }); }
  await env.DB.prepare('DELETE FROM sessions WHERE id = ?').bind(user.here).run(); return json({ ok: true }, 200, cookie(env, '', 0));
}

export async function profile(env, req, user, b) {
  if (req.method === 'PATCH') { const name = String(b?.name ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 60); await env.DB.prepare('UPDATE users SET name = ? WHERE id = ?').bind(name, user.id).run(); return json({ name }); }
  if (req.method === 'DELETE') {
    const q = s => env.DB.prepare(s).bind(user.id);
    await env.DB.batch([q('DELETE FROM hits WHERE code IN (SELECT code FROM links WHERE owner = ?)'), q('DELETE FROM reports WHERE code IN (SELECT code FROM links WHERE owner = ?)'), q("UPDATE links SET state = 3, url = '', keyhash = '', owner = '' WHERE owner = ?"),
      q('DELETE FROM sessions WHERE user = ?'), env.DB.prepare('DELETE FROM codes WHERE email = ?').bind(user.email), q('DELETE FROM users WHERE id = ?')]);
    return json({ ok: true }, 200, cookie(env, '', 0));
  }
  const [n, s] = await env.DB.batch([
    env.DB.prepare('SELECT COUNT(*) AS links, (SELECT COALESCE(SUM(h.n), 0) FROM links l JOIN hits h ON h.code = l.code WHERE l.owner = ?1) AS clicks FROM links WHERE owner = ?1 AND state < 3').bind(user.id),
    env.DB.prepare('SELECT id, device, created FROM sessions WHERE user = ? AND expires > ? ORDER BY created DESC LIMIT 20').bind(user.id, now()),
  ]);
  return json({ id: user.id, left: left(user), email: user.email, name: user.name, created: user.created, ...n.results[0], devices: s.results.map(x => ({ device: x.device, created: x.created, here: x.id === user.here })) });
}

export async function list(env, user, url) { // 40 links at a time, with a picture of all of them on the first page
  const p = url.searchParams, from = Math.min(1e5, Math.max(0, parseInt(p.get('from')) || 0)), find = (p.get('find') || '').trim().toLowerCase().slice(0, 100), first = clean(p.get('first'));
  const ask = [env.DB.prepare(`SELECT l.*, (SELECT COALESCE(SUM(n), 0) FROM hits h WHERE h.code = l.code) AS total FROM links l WHERE owner = ?1 AND state < 3 AND (?2 = '' OR instr(l.code, ?2) > 0 OR instr(lower(l.url), ?2) > 0) ORDER BY l.code = ?3 DESC, ${p.get('sort') === 'clicks' ? 'total DESC, ' : ''}l.created DESC, l.code LIMIT 41 OFFSET ?4`).bind(user.id, find, first, from)];
  if (!from && !find) ask.push(env.DB.prepare('SELECT COUNT(*) AS n FROM links WHERE owner = ? AND state < 3').bind(user.id), env.DB.prepare('SELECT h.day AS k, SUM(h.n) AS n FROM links l JOIN hits h ON h.code = l.code WHERE l.owner = ? GROUP BY h.day ORDER BY h.day DESC').bind(user.id));
  const [l, c, d] = await env.DB.batch(ask);
  return json({ links: l.results.slice(0, 40).map(x => ({ ...shown(x), total: x.total })), more: l.results.length > 40, ...(c && { all: { links: c.results[0].n, clicks: d.results.reduce((a, x) => a + x.n, 0), days: d.results.slice(0, 30), today: today() } }) });
}

export async function claim(env, user, b) { // moves links kept in a browser into the account. Their old private links stop working.
  const ask = Array.isArray(b.links) ? b.links.slice(0, 40) : [], codes = [...new Set(ask.map(x => clean(x?.code)))].filter(c => NAME.test(c)); if (!codes.length) return json({ codes: [] });
  const marks = a => a.map(() => '?').join(), rows = (await env.DB.prepare(`SELECT code, keyhash FROM links WHERE state < 3 AND owner = '' AND code IN (${marks(codes)})`).bind(...codes).all()).results, mine = [];
  for (const x of ask) { const l = rows.find(r => r.code === clean(x?.code)); if (l && !mine.includes(l.code) && typeof x.key === 'string' && x.key && await same(l.keyhash, await sha(x.key))) mine.push(l.code); }
  if (mine.length) await env.DB.prepare(`UPDATE links SET owner = ?, keyhash = '' WHERE owner = '' AND code IN (${marks(mine)})`).bind(user.id, ...mine).run();
  return json({ codes: mine });
}
