// Runs the built Worker on this computer with an empty database. Outside services are replaced by stand-ins.
import { Miniflare, Response, convertV4MiniflareOptions } from 'miniflare';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:net';
const at = p => new URL('../' + p, import.meta.url);
// A stand-in mail server. It keeps each message in `box`.
export const box = []; let mailPort, seen = {};
const post = createServer(s => { let data = null, buf = ''; s.setEncoding('utf8'); s.on('error', () => {}); s.write('220 test\r\n'); s.on('data', d => { buf += d; let i;
  while ((i = buf.indexOf('\r\n')) >= 0) { const l = buf.slice(0, i); buf = buf.slice(i + 2);
    if (data !== null) { if (l === '.') { box.push({ ...seen, text: data }); data = null; s.write('250 kept\r\n'); } else data += l.replace(/^\.\./, '.') + '\n'; continue; }
    if (/^EHLO/.test(l)) s.write('250-test\r\n250-SIZE 100\r\n250 AUTH PLAIN\r\n'); else if (/^AUTH/.test(l)) { seen = { auth: Buffer.from(l.slice(11), 'base64').toString() }; s.write(globalThis.badPass ? '535-5.7.8 Username and Password\r\n535 5.7.8 not accepted\r\n' : '235 ok\r\n'); }
    else if (/^MAIL|^RCPT/.test(l)) { seen[l.slice(0, 4)] = l; s.write('250 ok\r\n'); } else if (l === 'DATA') { data = ''; s.write('354 go\r\n'); } else if (l === 'QUIT') s.end('221 bye\r\n'); else s.write('500 what\r\n'); } }); });
export async function start(port, noMail) {
  if (!mailPort) mailPort = await new Promise(ok => post.listen(0, '127.0.0.1', () => ok(post.address().port)));
  const mf = new Miniflare(convertV4MiniflareOptions({
    modules: [{ type: 'ESModule', path: 'worker.js', contents: readFileSync(at('dist/worker.js'), 'utf8') }],
    compatibilityDate: '2026-12-01', d1Databases: { DB: 'kurukku' }, bindings: { ADMIN_KEY: 'test-admin-key-1', TEST_MAIL: '1', SMTP_HOST: '127.0.0.1', SMTP_PORT: String(mailPort), ...(!noMail && { SMTP_USER: 'sender@example.com', SMTP_PASS: 'abcd efgh ijkl mnop', RAZORPAY_WEBHOOK_SECRET: 'hook' }), ...(port && { DEV: '1' }) }, ...(port && { port }),
    outboundService(req) {
      const u = new URL(req.url);
      if (u.hostname === 'security.cloudflare-dns.com') { const n = u.searchParams.get('name'); return Response.json(/nosuch/.test(n) ? { Status: 3 } : { Status: 0, Answer: [{ data: /evil/.test(n) || (n === 'turns.example' && globalThis.turned) ? '0.0.0.0' : '93.184.216.34' }] }); }
      if (u.hostname === 'cdn.jsdelivr.net') return new Response(readFileSync(at('node_modules/' + u.pathname.slice(5).replace(/@[\d.]+\//, '/'))));
      return new Response('outside', { status: 599 });
    },
  }));
  const db = await mf.getD1Database('DB');
  for (const q of (readFileSync(at('schema.sql'), 'utf8') + readFileSync(at('accounts.sql'), 'utf8') + readFileSync(at('ads.sql'), 'utf8')).replace(/^--.*$/gm, '').split(';').map(s => s.trim()).filter(Boolean)) await db.prepare(q).run();
  return { mf, db };
}
