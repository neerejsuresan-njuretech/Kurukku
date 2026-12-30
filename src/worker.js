// Kurukku. One Worker answers both addresses: the website, and the short links themselves.
import C from './config.js';
import css from '../dist/app.css.txt';
import app from '../dist/app.fn.js';
import * as P from './pages.js';
import * as A from './account.js';
import { logo } from './letter.js';
import { mailOn } from './mail.js';
import { left, ours, payOn, spend, told } from './pay.js';
import { DAY, LONG, NAME, clean, fail, json, now, random, same, sha, shown, today, tooMany, visitor } from './base.js';

const EASY = '23456789abcdefghjkmnpqrstuvwxyz'; // no 0/o or 1/i/l, so a code can be read out or typed from paper

const SAFE = {
  'content-security-policy': "default-src 'none'; style-src 'self'; script-src 'self'; font-src 'self'; img-src 'self' data: blob:; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
  'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin', 'strict-transport-security': 'max-age=31536000',
};
const GOOGLE = 'https://*.googlesyndication.com https://*.doubleclick.net https://*.googleadservices.com https://*.googletagservices.com https://*.adtrafficquality.google https://*.google.com https://*.google.co.in https://*.gstatic.com';
// Pages with ad spaces also let Google's ad scripts in. The rest keep the strict rule above.
const adRule = nonce => `default-src 'none'; style-src 'self' 'unsafe-inline'; script-src 'self' 'nonce-${nonce}' 'unsafe-eval' ${GOOGLE}; font-src 'self' data: https:; img-src 'self' data: blob: https:; connect-src 'self' https:; frame-src https:; form-action 'self'; base-uri 'none'; frame-ancestors 'none'`;
const html = (body, status = 200, more) => new Response(body, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache', ...SAFE, ...more } });

// Files kept on a public library server, at fixed versions, passed on from this address.
const FILES = {
  '/f/overpass.woff2': ['npm/@fontsource-variable/overpass@6.0.1/files/overpass-latin-wght-normal.woff2', 'font/woff2'],
  '/f/qr.js': ['npm/qrcode-generator@2.0.4/dist/qrcode.js', 'text/javascript'],
  '/share.png': ['gh/neerejsuresan-njuretech/Kurukku@599dd3e74f0a80d1b793f304bda31c3818d25f46/share.png', 'image/png'], // from this repository, at the commit named here
};
async function asset(path) {
  const send = (body, type, age = 300) => new Response(body, { headers: { 'content-type': type, 'cache-control': `public, max-age=${age}`, 'x-content-type-options': 'nosniff' } });
  if (path === '/app.css') return send(css, 'text/css; charset=utf-8');
  if (path === '/app.js') return send(`(${app})()`, 'text/javascript; charset=utf-8');
  if (path === '/icon.svg' || path === '/favicon.ico') return send(P.icon, 'image/svg+xml', DAY);
  if (path === '/logo.png') return send(Uint8Array.from(atob(logo), c => c.charCodeAt(0)), 'image/png', 30 * DAY); // shown in emails
  const f = Object.hasOwn(FILES, path) && FILES[path]; if (!f) return null;
  const r = await fetch('https://cdn.jsdelivr.net/' + f[0], { cf: { cacheEverything: true, cacheTtl: 30 * DAY } });
  return r.ok ? send(r.body, f[1], 365 * DAY) : new Response('Not available', { status: 502 });
}

/* ---- checks ---- */
function tidy(raw) { // gives a URL, or a sentence saying what is wrong
  let s = typeof raw === 'string' ? raw.trim() : ''; if (!s) return 'Paste the long link first.';
  if (s.length > 4000) return 'That link is over 4,000 characters, which is too long.';
  if (!/^https?:\/\//i.test(s)) { if (/^[a-z][a-z0-9+.-]*:(?!\d)/i.test(s)) return 'Only web links work here: they start with http or https.'; s = 'https://' + s; }
  let u; try { u = new URL(s); } catch { return 'That does not look like a web link. Copy it again from the address bar.'; }
  const h = u.hostname.replace(/\.$/, '');
  if (u.username || u.password) return 'Take the user name and password out of the link first.';
  if (!h.includes('.') || h.startsWith('[') || /^[\d.]+$/.test(h) || /\.(local|localhost|internal|lan|home|test|invalid)$/.test(h)) return 'Use the address of a public website, such as example.com.';
  if (h === C.short) return 'That is already a Kurukku link.';
  if (C.shorteners.some(x => h === x || h.endsWith('.' + x))) return 'That link is already shortened. Open it, then copy the full address it leads to.';
  return u;
}

async function look(host) { // Cloudflare's family of resolvers has one that blocks malware and phishing sites. It answers 0.0.0.0 for them.
  try {
    const r = await fetch(`https://security.cloudflare-dns.com/dns-query?name=${encodeURIComponent(host)}&type=A`, { headers: { accept: 'application/dns-json' }, signal: AbortSignal.timeout(2500) });
    const d = await r.json(); if (d.Status === 3) return 'none';
    return (d.Answer || []).some(a => a.data === '0.0.0.0') ? 'bad' : 'ok';
  } catch { return 'unknown'; }
}

/* ---- the website's requests ---- */
const until = days => days ? now() + days * DAY : 0;

async function make(env, req, b, user) {
  const u = tidy(b.url); if (typeof u === 'string') return fail(u);
  const name = clean(b.name), days = Number(b.days) || 0;
  if (!C.keep.includes(days)) return fail('Choose how long to keep the link from the list.');
  if (name && !NAME.test(name)) return fail('A name needs 3 to 40 letters or numbers, in English or Malayalam. Use - in place of spaces.');
  if (name && C.reserved.includes(name)) return fail(`The name “${name}” is kept for Kurukku. Try another.`, 409);
  if (await tooMany(env, await visitor(env, req), 'n', C.perHour)) return fail('That is a lot of links from one network in an hour. Try again in an hour.', 429);
  const seen = await look(u.hostname);
  if (seen === 'none') return fail(`No website was found at ${u.hostname}. Check the spelling.`);
  if (seen === 'bad') return fail(`${u.hostname} is on a list of harmful sites, so it cannot be shortened.`, 403);
  const key = user ? '' : random(24, LONG), hash = user ? '' : await sha(key), t = now(), expires = until(days);
  for (let i = 0; i < (name ? 1 : 6); i++) {
    const code = name || random(i < 3 ? 5 : 7, EASY); if (C.reserved.includes(code)) continue;
    const r = await env.DB.prepare('INSERT INTO links (code, url, keyhash, created, expires, checked, owner) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT (code) DO NOTHING RETURNING *').bind(code, u.href, hash, t, expires, t, user?.id || '').first();
    if (r) return json({ ...shown(r), key, left: ours(r.url) ? null : user ? left(user) : 0 }); // null: never shows ads
  }
  return fail(name ? `The name “${name}” is taken. Try another.` : 'No free code was found. Try once more.', 409);
}

async function owned(env, code, key, user) { // by the account that holds it, or by its private key
  const l = await env.DB.prepare('SELECT * FROM links WHERE code = ?').bind(clean(code)).first();
  if (!l || l.state === 3) return null;
  return (l.owner ? user?.id === l.owner : typeof key === 'string' && key && await same(l.keyhash, await sha(key))) ? l : null;
}

async function one(env, req, code, user) {
  const l = await owned(env, code, req.headers.get('x-key'), user); if (!l) return fail('This link was not found, or it is not yours to change.', 404);
  if (req.method === 'DELETE') {
    await env.DB.batch([env.DB.prepare("UPDATE links SET state = 3, url = '', keyhash = '', owner = '' WHERE code = ?").bind(l.code), env.DB.prepare('DELETE FROM hits WHERE code = ?').bind(l.code)]);
    return json({ ok: true });
  }
  if (req.method === 'PATCH') {
    if (l.state) return fail('This link is paused, so it cannot be changed. Write to ' + C.email + '.', 403);
    const b = await read(req), u = tidy(b?.url); if (typeof u === 'string') return fail(u);
    if (await tooMany(env, await visitor(env, req), 'n', C.perHour)) return fail('Too many changes from one network in an hour. Try again in an hour.', 429);
    const seen = await look(u.hostname);
    if (seen === 'none') return fail(`No website was found at ${u.hostname}. Check the spelling.`);
    if (seen === 'bad') return fail(`${u.hostname} is on a list of harmful sites, so it cannot be used.`, 403);
    return json(shown(await env.DB.prepare('UPDATE links SET url = ?, checked = ? WHERE code = ? RETURNING *').bind(u.href, now(), l.code).first()));
  }
  const by = (col, more = 'ORDER BY n DESC LIMIT 8') => env.DB.prepare(`SELECT ${col} AS k, SUM(n) AS n FROM hits WHERE code = ? GROUP BY ${col} ${more}`).bind(l.code);
  const [d, c, v, s, t] = await env.DB.batch([by('day', 'ORDER BY day DESC LIMIT 30'), by('country'), by('device'), by('site'), env.DB.prepare('SELECT COALESCE(SUM(n), 0) AS n FROM hits WHERE code = ?').bind(l.code)]);
  return json({ ...shown(l), total: t.results[0].n, today: today(), days: d.results, countries: c.results, devices: v.results, sites: s.results });
}

async function mine(env, b) { // click totals for the list kept in a browser
  const ask = Array.isArray(b.links) ? b.links.slice(0, 40) : [];
  const codes = [...new Set(ask.map(x => clean(x?.code)))].filter(c => NAME.test(c)); if (!codes.length) return json({ links: [] });
  const rows = (await env.DB.prepare(`SELECT * FROM links WHERE state < 3 AND owner = '' AND code IN (${codes.map(() => '?').join()})`).bind(...codes).all()).results;
  const live = []; for (const x of ask) { const l = rows.find(r => r.code === clean(x?.code)); if (l && !live.includes(l) && typeof x.key === 'string' && await same(l.keyhash, await sha(x.key))) live.push(l); }
  const sums = live.length ? (await env.DB.prepare(`SELECT code, SUM(n) AS n FROM hits WHERE code IN (${live.map(() => '?').join()}) GROUP BY code`).bind(...live.map(l => l.code)).all()).results : [];
  return json({ links: live.map(l => ({ ...shown(l), total: sums.find(s => s.code === l.code)?.n || 0 })) });
}

async function report(env, req, b) {
  const code = clean(String(b.code || '').replace(/^\s*(https?:\/\/)?[^/\s]*\//i, '').replace(/\+$/, '')), why = String(b.why || '').trim().slice(0, 500);
  if (why.length < 5) return fail('Say in a few words what is wrong with the link.');
  const who = await visitor(env, req); if (await tooMany(env, who, 'r', 10)) return fail('Too many reports from one network in an hour. Write to ' + C.email + '.', 429);
  if (!await env.DB.prepare('SELECT 1 FROM links WHERE code = ? AND state < 3').bind(code).first()) return fail('No Kurukku link has that ending. Paste the whole short link.', 404);
  await env.DB.batch([
    env.DB.prepare('INSERT INTO reports (code, who, why, at) VALUES (?, ?, ?, ?) ON CONFLICT (code, who) DO UPDATE SET why = excluded.why').bind(code, who, why, now()),
    env.DB.prepare('UPDATE links SET reports = (SELECT COUNT(*) FROM reports WHERE code = ?1) WHERE code = ?1').bind(code),
  ]);
  return json({ ok: true });
}

async function admin(env, req, b) { // off until ADMIN_KEY is set in Cloudflare
  if (!env.ADMIN_KEY || env.ADMIN_KEY.length < 12) return fail('Set a secret named ADMIN_KEY, of 12 characters or more, in Cloudflare first.', 503);
  if (typeof b.key !== 'string' || !await same(b.key, env.ADMIN_KEY)) return await tooMany(env, await visitor(env, req), 'a', 10) ? fail('Too many tries. Wait an hour.', 429) : fail('That key is wrong.', 403);
  const code = clean(b.code);
  if (b.act === 'pause') await env.DB.prepare('UPDATE links SET state = 1 WHERE code = ? AND state < 3').bind(code).run();
  if (b.act === 'resume') await env.DB.batch([env.DB.prepare('UPDATE links SET state = 0, reports = 0 WHERE code = ? AND state < 3').bind(code), env.DB.prepare('DELETE FROM reports WHERE code = ?').bind(code)]);
  const [t, l] = await env.DB.batch([
    env.DB.prepare('SELECT (SELECT COUNT(*) FROM links WHERE state < 3) AS links, (SELECT COALESCE(SUM(n), 0) FROM hits) AS clicks'),
    env.DB.prepare("SELECT code, url, created, expires, state, reports, (SELECT GROUP_CONCAT(why, ' / ') FROM reports r WHERE r.code = links.code) AS why, (SELECT email FROM users u WHERE u.id = links.owner) AS owner FROM links WHERE state < 3 ORDER BY (reports > 0 AND state = 0) DESC, created DESC LIMIT 100"),
  ]);
  return json({ ...t.results[0], list: l.results.map(x => ({ ...shown(x), reports: x.reports, why: x.why, owner: x.owner })) });
}

async function read(req) { try { if (Number(req.headers.get('content-length')) > 20000) return null; const b = JSON.parse((await req.text()).slice(0, 20000)); return b && typeof b === 'object' ? b : null; } catch { return null; } }

async function api(env, req, url) {
  if (url.pathname === '/api/razorpay' && req.method === 'POST') return told(env, req);
  const from = req.headers.get('origin'); if (from && new URL(from).host !== url.host) return fail('Not allowed from this site.', 403);
  const m = url.pathname.match(/^\/api\/links\/([^/]+)$/); if (m) { let code; try { code = decodeURIComponent(m[1]); } catch { return fail('Not found.', 404); } return ['GET', 'PATCH', 'DELETE'].includes(req.method) ? one(env, req, code, await A.session(env, req)) : fail('Not found.', 404); }
  const path = url.pathname, listing = path === '/api/links' && req.method === 'GET', me = path === '/api/me' && ['GET', 'PATCH', 'DELETE'].includes(req.method);
  if (listing || me || path === '/api/claim' || path === '/api/logout') {
    const user = await A.session(env, req); if (!user) return fail('You are signed out. Sign in again.', 401);
    if (listing) return A.list(env, user, url);
    const b = req.method === 'GET' || req.method === 'DELETE' ? {} : await read(req); if (!b) return fail('That request could not be read.');
    if (me) return A.profile(env, req, user, b);
    if (req.method === 'POST') return path === '/api/claim' ? A.claim(env, user, b) : A.logout(env, user, b);
  }
  if (req.method !== 'POST') return fail('Not found.', 404);
  const b = await read(req); if (!b) return fail('That request could not be read.');
  switch (path) {
    case '/api/links': return make(env, req, b, await A.session(env, req));
    case '/api/login': return A.login(env, req, b);
    case '/api/verify': return A.verify(env, req, b);
    case '/api/mine': return mine(env, b);
    case '/api/report': return report(env, req, b);
    case '/api/admin': return admin(env, req, b);
  }
  return fail('Not found.', 404);
}

/* ---- the short links ---- */
const BOT = /(?<!cu)bot|crawl|spider|preview|facebookexternalhit|whatsapp|slurp|embed|curl|wget|python|headless|monitor/i;

const person = req => { // not a bot, a link preview or a browser loading ahead
  const ua = req.headers.get('user-agent') || ''; return req.method === 'GET' && !!ua && !BOT.test(ua) && !/prefetch|prerender/i.test(req.headers.get('sec-purpose') || req.headers.get('purpose') || '');
};
function count(env, req, code) {
  const ua = req.headers.get('user-agent');
  let site = ''; try { site = new URL(req.headers.get('referer')).hostname.replace(/^www\./, '').slice(0, 60); } catch { /* opened directly */ }
  const device = /ipad|tablet|android(?!.*mobile)/i.test(ua) ? 'Tablet' : /mobi|iphone|android/i.test(ua) ? 'Phone' : 'Computer';
  return env.DB.prepare('INSERT INTO hits (code, day, country, device, site, n) VALUES (?, ?, ?, ?, ?, 1) ON CONFLICT DO UPDATE SET n = n + 1').bind(code, today(), String(req.cf?.country || '').slice(0, 2), device, site).run();
}
async function again(env, l) { // sites can turn bad later, so a link in use is checked once a day
  const bad = await look(new URL(l.url).hostname) === 'bad';
  await env.DB.prepare('UPDATE links SET checked = ?, state = CASE WHEN state = 0 AND ? THEN 2 ELSE state END WHERE code = ?').bind(now(), bad ? 1 : 0, l.code).run();
}

async function go(env, req, ctx, url) {
  if (url.pathname === '/') return Response.redirect(`https://${C.main}/`, 302);
  if (url.pathname === '/robots.txt') return new Response('User-agent: *\nAllow: /\n');
  let code; try { code = clean(decodeURIComponent(url.pathname.slice(1)).replace(/\/$/, '')); } catch { code = ''; }
  const peek = code.endsWith('+'); if (peek) code = code.slice(0, -1);
  const quiet = { 'x-robots-tag': 'noindex', 'cache-control': 'no-store' };
  const l = NAME.test(code) ? await env.DB.prepare('SELECT * FROM links WHERE code = ?').bind(code).first() : null;
  if (!l) return html(P.stop('No link here', 'Nothing is kept at this address. Check the ending for a missing or wrong letter.'), 404, quiet);
  if (l.state === 3) return html(P.stop('This link was deleted', 'The person who made it has taken it down.'), 410, quiet);
  if (l.state === 2) return html(P.stop('This link is paused', 'The site it leads to is on a list of harmful sites, so Kurukku no longer opens it.'), 410, quiet);
  if (l.state === 1) return html(P.stop('This link is paused', 'It was reported and has been stopped.'), 410, quiet);
  if (l.expires && l.expires < now()) return html(P.stop('This link has ended', 'It was made to work for a limited time, and that time is over.'), 410, quiet);
  if (now() - l.checked > DAY) ctx.waitUntil(again(env, l));
  if (peek || l.reports >= C.reportsToWarn) return html(P.peek(l, !peek), 200, quiet);
  if (person(req)) {
    ctx.waitUntil(count(env, req, l.code));
    if (!ours(l.url) && !await spend(env, l.owner)) { // free: one of the group's own sites comes first
      const nonce = random(20, LONG), site = C.house.sites[crypto.getRandomValues(new Uint32Array(1))[0] % C.house.sites.length], d = C.house.domain;
      return html(P.visit(l, site, nonce), 200, { ...quiet, 'content-security-policy': `default-src 'none'; frame-src https://${d} https://*.${d}; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}'; img-src data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'` });
    }
  }
  return new Response(null, { status: 302, headers: { location: l.url, ...quiet } });
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url), path = url.pathname;
    try {
      if (url.protocol === 'http:' && !env.DEV) { url.protocol = 'https:'; return Response.redirect(url.href, 301); }
      if (req.method === 'GET' || req.method === 'HEAD') { const a = await asset(path); if (a) return a; }
      if (url.host === C.short) return req.method === 'GET' || req.method === 'HEAD' ? await go(env, req, ctx, url) : fail('Not found.', 404);
      if (path.startsWith('/api/')) return await api(env, req, url);
      if (path === '/robots.txt') return new Response(`User-agent: *\nDisallow: /admin\nDisallow: /links\nSitemap: https://${C.main}/sitemap.xml\n`);
      if (path === '/sitemap.xml') return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['', 'ad-free', 'report', 'privacy', 'terms', 'refunds'].map(p => `<url><loc>https://${C.main}/${p}</loc><lastmod>${C.updatedOn}</lastmod></url>`).join('')}</urlset>`, { headers: { 'content-type': 'application/xml' } });
      if (path === '/llms.txt') return new Response(P.guide, { headers: { 'content-type': 'text/plain; charset=utf-8' } });
      if (path === `/${C.indexNow}.txt`) return new Response(C.indexNow);
      const page = P.pages[path.length > 1 ? path.replace(/\/$/, '') : path];
      if (page) { const user = await A.session(env, req); const ads = page.includes('<aside class="ad"'), nonce = ads && random(20, LONG), out = P.dress(page, mailOn(env), payOn(env), user); return html(ads ? out.replaceAll('<script', `<script nonce="${nonce}"`) : out, 200, { ...(user && { 'cache-control': 'private, no-store' }), ...(ads && { 'content-security-policy': adRule(nonce) }) }); }
      return html(P.stop('Page not found', 'Kurukku has no page at this address.'), 404);
    } catch (e) {
      console.error(JSON.stringify({ message: 'request failed', path, error: String(e?.message || e) }));
      return path.startsWith('/api/') ? fail('Something went wrong on our side. Try again in a minute.', 500) : html(P.stop('Something went wrong', 'Try again in a minute.'), 500);
    }
  },
};
