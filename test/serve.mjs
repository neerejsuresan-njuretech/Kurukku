// Runs the built Worker on this computer with an empty database. Outside services are replaced by stand-ins.
import { Miniflare, Response, convertV4MiniflareOptions } from 'miniflare';
import { readFileSync } from 'node:fs';
const at = p => new URL('../' + p, import.meta.url);
export async function start(port) {
  const mf = new Miniflare(convertV4MiniflareOptions({
    modules: [{ type: 'ESModule', path: 'worker.js', contents: readFileSync(at('dist/worker.js'), 'utf8') }],
    compatibilityDate: '2026-12-01', d1Databases: { DB: 'kurukku' }, bindings: { ADMIN_KEY: 'test-admin-key-1', ...(port && { DEV: '1' }) }, ...(port && { port }),
    outboundService(req) {
      const u = new URL(req.url);
      if (u.hostname === 'security.cloudflare-dns.com') { const n = u.searchParams.get('name'); return Response.json(/nosuch/.test(n) ? { Status: 3 } : { Status: 0, Answer: [{ data: /evil/.test(n) || (n === 'turns.example' && globalThis.turned) ? '0.0.0.0' : '93.184.216.34' }] }); }
      if (u.hostname === 'cdn.jsdelivr.net') return new Response(readFileSync(at('node_modules/' + u.pathname.slice(5).replace(/@[\d.]+\//, '/'))));
      return new Response('outside', { status: 599 });
    },
  }));
  const db = await mf.getD1Database('DB');
  for (const q of readFileSync(at('schema.sql'), 'utf8').replace(/^--.*$/gm, '').split(';').map(s => s.trim()).filter(Boolean)) await db.prepare(q).run();
  return { mf, db };
}
