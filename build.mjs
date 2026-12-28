// Makes dist/worker.js: one file holding the Worker, its pages, styles and browser code.
import { build } from 'esbuild';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
mkdirSync('dist', { recursive: true });
const o = { bundle: true, minify: true, charset: 'utf8', legalComments: 'none', logLevel: 'warning', target: 'es2022' };
await build({ ...o, entryPoints: ['src/app.css'], outfile: 'dist/app.css.txt', external: ['/f/*'], loader: { '.css': 'css' } });
await build({ ...o, entryPoints: ['src/app.js'], outfile: 'dist/app.js.txt', format: 'esm' });
writeFileSync('dist/app.fn.js', `export default function () {${readFileSync('dist/app.js.txt', 'utf8')}}`); // sent to browsers as text
await build({ ...o, entryPoints: ['src/worker.js'], outfile: 'dist/worker.js', format: 'esm', loader: { '.txt': 'text' }, external: ['cloudflare:sockets'], minify: false, minifyWhitespace: true, minifySyntax: true }); // names are kept, so errors in the logs can be read and updates stay small
// Wrapped in a function, so the file can also be uploaded through Cloudflare's API as it is.
const out = readFileSync('dist/worker.js', 'utf8').trim(), end = /export\s*\{\s*([\w$]+) as default\s*\};?$/, main = out.match(end)[1];
const body = `()=>{${out.replace(end, '')}return ${main}}`;
writeFileSync('dist/body.txt', body); writeFileSync('dist/worker.js', `const W=${body};export default W();`);
console.log('dist/worker.js', body.length, 'characters');
