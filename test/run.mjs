import { start } from './serve.mjs';
const { mf, db } = await start(); let bad = 0, n = 0;
const is = (what, got, want) => { n++; const ok = want instanceof RegExp ? want.test(got) : got === want; if (!ok) { bad++; console.log('FAIL', what, '| got', got, '| want', want); } };
const M = 'https://kurukku.njuregroup.in', K = 'https://k.njuregroup.in', PHONE = 'Mozilla/5.0 (Linux; Android 16; Pixel 9) AppleWebKit/537.36 Chrome/143 Mobile Safari/537.36';
let ip = 1; const f = (u, o = {}) => mf.dispatchFetch(u, { redirect: 'manual', ...o, headers: { 'user-agent': PHONE, 'cf-connecting-ip': '10.0.0.' + ip, ...o.headers } });
const post = async (p, b, h) => { const r = await f(M + p, { method: 'POST', body: JSON.stringify(b), headers: { origin: M, ...h } }); return { s: r.status, ...await r.json() }; };
const dest = async r => r.headers.get('location') || (await r.text()).match(/id="go" href="([^"]+)"/)?.[1].replace(/&amp;/g, '&'); // straight away, or through the free page
const wait = ms => new Promise(r => setTimeout(r, ms));

const a = await post('/api/links', { url: 'example.com/a?b=1&c=<x>', name: 'Onam-2027', days: 0 });
is('make', a.s, 200); is('name', a.short, K + '/onam-2027'); is('https added', a.url, 'https://example.com/a?b=1&c=%3Cx%3E'); is('key', a.key, /^[A-Za-z0-9]{24}$/);
is('taken', (await post('/api/links', { url: 'example.com', name: 'onam-2027' })).s, 409);
const r = await post('/api/links', { url: 'https://example.com/' }); is('random code', r.code, /^[2-9a-hjkmnp-z]{5}$/);
for (const [u, e] of [['', /Paste/], ['javascript:alert(1)', /Only web links/], ['javascript:1', /public website/], ['ftp://a.com', /Only web/], ['http://localhost/x', /public/], ['http://10.0.0.1/', /public/], ['http://[::1]/', /public/], ['http://2130706433/', /public/], ['https://user:pw@bank.com', /password/], ['https://bit.ly/x', /already shortened/], [K + '/abc', /already a Kurukku/], ['https://nosuch.example', /No website/], ['https://evil.example/x', /harmful/], ['x'.repeat(4001), /4,000/], [{ a: 1 }, /Paste/]]) is('refuse ' + String(u).slice(0, 30), (await post('/api/links', { url: u })).error, e);
for (const nm of ['ab', 'admin', 'a b c', '-abc', '../x', 'a'.repeat(41), 'абв']) is('bad name ' + nm.slice(0, 9), String((await post('/api/links', { url: 'example.com', name: nm })).s), /40[09]/);
is('bad days', (await post('/api/links', { url: 'example.com', days: 5 })).s, 400);
is('other site', (await post('/api/links', { url: 'example.com' }, { origin: 'https://x.com' })).s, 403);
is('bad body', (await f(M + '/api/links', { method: 'POST', body: '{' })).status, 400);
const ml = await post('/api/links', { url: 'https://example.com/ml', name: 'ഓണം' }); is('malayalam', ml.s, 200);
is('malayalam opens', await dest(await f(K + '/' + encodeURIComponent('ഓണം'))), 'https://example.com/ml');

let g = await f(K + '/onam-2027', { headers: { referer: 'https://www.instagram.com/p/1' } }); is('free page', g.status, 200); is('to', await dest(g), a.url); is('no store', g.headers.get('cache-control'), 'no-store');
await f(K + '/ONAM-2027/'); await f(K + '/onam-2027', { headers: { 'user-agent': 'WhatsApp/2.23' } }); await f(K + '/onam-2027', { method: 'HEAD' }); await wait(300);
const own = (m, code, key, b) => f(`${M}/api/links/${encodeURIComponent(code)}`, { method: m, headers: { 'x-key': key || '', origin: M }, ...(b && { body: JSON.stringify(b) }) });
let s = await (await own('GET', 'onam-2027', a.key)).json(); is('two real clicks', s.total, 2); is('site', s.sites.map(x => x.k).sort().join('|'), '|instagram.com'); is('device', s.devices[0].k, 'Phone'); is('day', s.days[0].k, s.today);
is('wrong key', (await own('GET', 'onam-2027', 'x')).status, 404); is('no key', (await own('DELETE', 'onam-2027')).status, 404);
is('mine', JSON.stringify((await post('/api/mine', { links: [{ code: 'onam-2027', key: a.key }, { code: r.code, key: a.key }, null] })).links.map(l => [l.code, l.total])), '[["onam-2027",2]]');
is('change', (await (await own('PATCH', 'onam-2027', a.key, { url: 'https://example.org/new' })).json()).url, 'https://example.org/new'); is('changed', await dest(await f(K + '/onam-2027')), 'https://example.org/new');
is('change to bad', (await own('PATCH', 'onam-2027', a.key, { url: 'https://evil.example' })).status, 403);

const x = await post('/api/links', { url: 'https://example.com/"><script>alert(1)</script>?q=<b>', name: 'xss' }); let p = await (await f(K + '/xss+')).text(); is('peek escapes', /<script/i.test(p), false); is('peek host', p, /example\.com/);
is('missing', (await f(K + '/zzzzz')).status, 404); is('bad percent', (await f(K + '/%E0%A4%A')).status, 404); is('root', (await f(K + '/')).headers.get('location'), M + '/'); is('http', (await f('http://k.njuregroup.in/onam-2027')).status, 301);
await db.prepare("UPDATE links SET expires = 5 WHERE code = 'xss'").run(); is('ended', (await f(K + '/xss')).status, 410);
for (ip = 11; ip < 14; ip++) is('report', (await post('/api/report', { code: 'https://k.njuregroup.in/onam-2027+', why: 'It is a scam' })).s, 200);
ip = 13; await post('/api/report', { code: 'onam-2027', why: 'Again a scam' }); is('one report each', (await db.prepare("SELECT reports r FROM links WHERE code='onam-2027'").first()).r, 3);
is('warned', await (await f(K + '/onam-2027')).text(), /Check before you open/);
is('admin wrong', (await post('/api/admin', { key: 'nope' })).s, 403); const ad = await post('/api/admin', { key: 'test-admin-key-1', act: 'list' }); is('admin first', ad.list?.[0].code, 'onam-2027'); is('reasons', ad.list?.[0].why, /scam/);
await post('/api/admin', { key: 'test-admin-key-1', act: 'pause', code: 'onam-2027' }); is('paused', (await f(K + '/onam-2027')).status, 410); is('paused cannot change', (await own('PATCH', 'onam-2027', a.key, { url: 'example.com' })).status, 403);
await post('/api/admin', { key: 'test-admin-key-1', act: 'resume', code: 'onam-2027' }); is('resumed', await dest(await f(K + '/onam-2027')), 'https://example.org/new');
await post('/api/links', { url: 'https://turns.example/', name: 'turns' }); globalThis.turned = true; await db.prepare("UPDATE links SET checked = 1 WHERE code = 'turns'").run(); await f(K + '/turns'); await wait(300); is('turned bad', (await f(K + '/turns')).status, 410);
is('delete', (await own('DELETE', 'onam-2027', a.key)).status, 200); is('deleted', (await f(K + '/onam-2027')).status, 410); is('name kept back', (await post('/api/links', { url: 'example.com', name: 'onam-2027' })).s, 409); is('erased', (await db.prepare("SELECT COUNT(*) n FROM hits WHERE code='onam-2027'").first()).n, 0);
ip = 50; let last; for (let i = 0; i < 41; i++) last = await post('/api/links', { url: 'example.com/' + i }); is('limit', last.s, 429); ip = 51; is('others not limited', (await post('/api/links', { url: 'example.com' })).s, 200);
is('no address kept', JSON.stringify((await db.prepare('SELECT * FROM used').all()).results).includes('10.0.0'), false);
for (const q of ['/', '/links', '/report', '/admin', '/privacy', '/terms', '/app.css', '/app.js', '/icon.svg', '/robots.txt', '/sitemap.xml', '/f/overpass.woff2', '/f/qr.js']) is(q, (await f(M + q)).status, 200);
is('no page', (await f(M + '/constructor')).status, 404); is('csp', (await f(M + '/')).headers.get('content-security-policy'), /default-src 'none'/);
{ const h = await (await f(M + '/')).text(), d = JSON.parse(h.match(/ld\+json">(.*?)<\/script>/)[1]); is('home data', d.name, 'Kurukku'); is('share picture named', h, /og:image" content="https:\/\/kurukku\.njuregroup\.in\/share\.png"/); const g = await f(M + '/llms.txt'); is('guide for AI tools', g.status + (await g.text()).slice(0, 9), '200# Kurukku'); is('sitemap', await (await f(M + '/sitemap.xml')).text(), /<lastmod>2026-12-29/); is('guide is not on short links', (await f(K + '/llms.txt')).status, 404); }
console.log(`${n - bad} of ${n} checks passed`); await mf.dispose(); process.exit(bad ? 1 : 0);
