// What runs in the visitor's browser.
import { short as START } from './config.js';

const $ = id => document.getElementById(id), page = document.body.dataset.page;
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k != null)); return e; };
const say = (text = '') => { $('err').textContent = text; };
const num = n => Number(n).toLocaleString('en-IN');
const clicks = n => `${num(n)} ${n === 1 ? 'click' : 'clicks'}`;
const bare = u => u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
const nice = s => { try { return decodeURI(s); } catch { return s; } };

// The visitor's links: [{ code, key }], newest first.
const store = {
  get() { try { const v = JSON.parse(localStorage.getItem('kurukku') || '[]'); return Array.isArray(v) ? v.filter(x => x && x.code && x.key) : []; } catch { return []; } },
  set(v) { try { localStorage.setItem('kurukku', JSON.stringify(v)); return true; } catch { return false; } },
  add(code, key) { return this.set([{ code, key }, ...this.get().filter(x => x.code !== code)]); },
  drop(code) { this.set(this.get().filter(x => x.code !== code)); },
};

async function ask(path, { method = 'POST', body, key } = {}) {
  let r; try { r = await fetch(path, { method, headers: { ...(body && { 'content-type': 'application/json' }), ...(key && { 'x-key': key }) }, body: body && JSON.stringify(body) }); } catch { throw Error('No connection. Check your internet and try again.'); }
  const d = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(Error(d.error || 'Something went wrong. Try again in a minute.'), { status: r.status }); return d;
}
async function copy(text, button) {
  try { await navigator.clipboard.writeText(text); } catch { const t = el('textarea', { value: text }); document.body.append(t); t.select(); document.execCommand('copy'); t.remove(); button.focus(); }
  const was = button.dataset.was ||= button.textContent; button.textContent = 'Copied'; clearTimeout(button.t); button.t = setTimeout(() => { button.textContent = was; }, 1800);
}

/* ---- QR codes ---- */
let lib; const qrlib = () => lib ||= new Promise((ok, no) => { const s = el('script', { src: '/f/qr.js', integrity: 'sha384-e9EFD6BGC90bkW9aDV5xbbBfzwN7G8YImHao2lfLVKV/hPB0E0go+H3I64h7oHtA', onload: () => ok(window.qrcode), onerror: () => { lib = null; s.remove(); no(Error('The QR code did not load. Try again.')); } }); document.head.append(s); });
async function drawQR(box, short, code) {
  const make = await qrlib(), q = make(0, 'M'); q.addData(encodeURI(short)); q.make();
  const n = q.getModuleCount(), px = Math.floor(1024 / (n + 8)), c = el('canvas', { width: px * (n + 8), height: px * (n + 8) }), g = c.getContext('2d');
  c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'QR code for ' + short);
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#16261b';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) g.fillRect((x + 4) * px, (y + 4) * px, px, px);
  const save = el('button', { type: 'button', textContent: 'Save picture', onclick: () => c.toBlob(b => { const a = el('a', { href: URL.createObjectURL(b), download: `kurukku-${code}.png` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }) });
  box.className = 'qr'; box.replaceChildren(c, save);
}

/* ---- the road: one hairpin bend for every 25 characters, up to the nine of Thamarassery Churam ---- */
let bend = { n: 9, wide: 1 }, frame;
function road({ n, wide }) {
  const svg = $('r1').ownerSVGElement, w = svg.clientWidth, h = svg.clientHeight, far = Math.min(150, w / 2 - 12); svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  let d = ''; for (let i = -6; i <= 126; i++) { const y = i / 120, s = Math.sin(y * Math.PI * n) * 1.5; d += `${d ? 'L' : 'M'}${(w / 2 + far * wide * Math.max(-1, Math.min(1, s * (1.25 - Math.abs(s) * .17)))).toFixed(1)} ${(y * h).toFixed(1)}`; }
  $('r1').setAttribute('d', d); $('r2').setAttribute('d', d);
}
function steer(to) {
  const from = { ...bend }, t0 = performance.now(), still = matchMedia('(prefers-reduced-motion:reduce)').matches; cancelAnimationFrame(frame);
  const step = t => { const k = still ? 1 : Math.min(1, (t - t0) / 750), e = 1 - (1 - k) ** 3; bend = { n: from.n + (to.n - from.n) * e, wide: from.wide + (to.wide - from.wide) * e }; road(bend); if (k < 1) frame = requestAnimationFrame(step); };
  frame = requestAnimationFrame(step);
}
const WORDS = 'no one two three four five six seven eight nine'.split(' ');

function home() {
  const f = $('make'), start = [$('bends').textContent, $('fact').textContent]; let made; road(bend); new ResizeObserver(() => road(bend)).observe($('r1').ownerSVGElement);
  const cap = v => { $('cap').textContent = v || 'your-name'; $('cap').className = v.length > 14 ? 'long' : ''; };
  const measure = () => {
    const len = $('url').value.trim().length, n = Math.min(9, Math.ceil(len / 25)); steer({ n: len ? n : 9, wide: 1 });
    $('bends').textContent = len ? `${num(len)} characters, ${WORDS[n]} hairpin ${n === 1 ? 'bend' : 'bends'}.` : start[0]; $('fact').textContent = len ? 'Now take the shortcut.' : start[1];
  };
  $('url').oninput = () => { say(); measure(); };
  $('name').oninput = () => { say(); const v = $('name').value.replace(/\s+/g, '-').toLowerCase(); if (v !== $('name').value) $('name').value = v; cap(v); };
  f.onsubmit = async e => {
    e.preventDefault(); say(); const b = f.querySelector('.main'), long = $('url').value.trim(); b.disabled = true; b.textContent = 'Shortening';
    try {
      made = await ask('/api/links', { body: { url: long, name: $('name').value, days: $('days').value } });
      const kept = store.add(made.code, made.key), short = bare(made.short);
      cap(made.code); $('got').textContent = short; $('to').textContent = 'Goes to ' + (bare(made.url).length > 90 ? bare(made.url).slice(0, 90) + '…' : bare(made.url)) + (kept ? '' : '. This browser is not saving data, so the link cannot be changed later.');
      $('see').href = '/links#' + encodeURIComponent(made.code); $('see').hidden = !kept; f.hidden = true; $('done').hidden = false; $('qrbox').hidden = true; $('qr').setAttribute('aria-expanded', 'false'); $('got').focus({ preventScroll: true });
      steer({ n: bend.n, wide: 0 }); $('bends').textContent = `${num(long.length)} characters down to ${short.length}.`; $('fact').textContent = 'No bends left.';
    } catch (x) { say(x.message); (/name/i.test(x.message) && x.status === 409 ? $('name') : $('url')).focus(); }
    b.disabled = false; b.textContent = 'Shorten link';
  };
  $('copy').onclick = e => copy(made.short, e.currentTarget);
  if (navigator.share) { $('share').hidden = false; $('share').onclick = () => navigator.share({ url: made.short }).catch(() => {}); }
  $('qr').onclick = async () => { const b = $('qrbox'), open = b.hidden; if (open) try { await drawQR(b, made.short, made.code); } catch (x) { b.textContent = x.message; } b.hidden = !open; $('qr').setAttribute('aria-expanded', open); };
  $('more').onclick = () => { f.reset(); f.hidden = false; $('done').hidden = true; cap(''); measure(); $('url').focus(); };
  if ($('url').value) measure(); if ($('name').value) cap($('name').value);
}

/* ---- my links ---- */
const country = c => { try { return c && c !== 'XX' && c !== 'T1' ? new Intl.DisplayNames(['en'], { type: 'region' }).of(c) : 'Not known'; } catch { return c; } };
const date = (d, more) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC', ...more });
function chart(s) { // the last 30 days, one bar a day
  const end = Date.parse(s.today), days = Array.from({ length: 30 }, (_, i) => { const d = new Date(end - (29 - i) * 864e5).toISOString().slice(0, 10); return { d, n: s.days.find(x => x.k === d)?.n || 0 }; });
  const top = Math.max(1, ...days.map(x => x.n)), NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), tip = el('p', { className: 'tip' });
  const add = (tag, a) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); svg.append(e); return e; };
  svg.setAttribute('viewBox', '0 0 300 130'); svg.setAttribute('preserveAspectRatio', 'none'); svg.setAttribute('role', 'group'); svg.setAttribute('aria-label', 'Clicks a day in the last 30 days');
  const rest = () => { const best = days.reduce((a, b) => b.n > a.n ? b : a); tip.textContent = best.n ? `Busiest day: ${date(best.d)}, ${clicks(best.n)}.` : 'No clicks in the last 30 days.'; }; rest();
  days.forEach((x, i) => {
    const hit = add('rect', { class: 'hit', x: i * 10, y: 0, width: 10, height: 130, tabindex: x.n ? 0 : -1, 'aria-label': `${date(x.d)}: ${clicks(x.n)}`, role: 'img' }), h = x.n ? Math.max(3, x.n / top * 124) : 0;
    hit.onpointerenter = hit.onfocus = hit.onclick = () => { tip.textContent = `${date(x.d)}: ${clicks(x.n)}.`; }; hit.onpointerleave = hit.onblur = rest;
    add('rect', { x: i * 10 + 1.5, y: 130 - h, width: 7, height: h, 'pointer-events': 'none' });
  });
  add('line', { x1: 0, x2: 300, y1: 130, y2: 130 });
  return el('div', { className: 'days' }, el('h3', { textContent: 'Clicks a day' }), tip, svg, el('div', { className: 'ends' }, el('span', { textContent: date(days[0].d) }), el('span', { textContent: 'Today' })));
}
const rank = (title, rows, label) => { const t = el('table', {}, el('caption', { textContent: title })); for (const r of rows) t.insertRow().append(el('td', { textContent: label(r.k) }), el('td', { textContent: num(r.n) })); return t; };

function item(l, key) {
  const node = el('article', { className: 'item' }), panel = el('div', { className: 'panel', hidden: true }), total = el('strong', { textContent: clicks(l.total ?? 0) }), to = el('p', { className: 'to' });
  const about = () => { to.textContent = 'Goes to ' + bare(l.url) + (l.state ? '. Paused by Njure Group.' : l.expires ? (l.expires * 1000 < Date.now() ? '. Ended ' : '. Ends ') + date(l.expires * 1000, { year: 'numeric', timeZone: undefined }) + '.' : ''); }; about();
  const btn = (textContent, onclick) => el('button', { type: 'button', textContent, onclick }); let open;
  const show = (what, fill) => async () => { if (open === what) { panel.hidden = true; open = null; return; } open = what; panel.hidden = false; panel.textContent = 'Loading'; try { panel.replaceChildren(...await fill()); } catch (x) { panel.textContent = x.message; } };
  const stats = show('stats', async () => {
    const s = await ask('/api/links/' + encodeURIComponent(l.code), { method: 'GET', key }); total.textContent = clicks(s.total);
    if (!s.total) return [el('p', { textContent: 'No clicks yet. They show here a few seconds after someone opens the link.' })];
    return [chart(s), el('div', { className: 'ranks' }, rank('Country', s.countries, country), rank('Came from', s.sites, k => k || 'Opened directly'), rank('Device', s.devices, k => k)), el('p', { className: 'dim', textContent: 'Days are counted in Indian time. Bots and link previews are left out.' })];
  });
  const change = show('change', async () => {
    const input = el('input', { type: 'url', value: l.url, id: 'c-' + l.code, autocomplete: 'off' }), err = el('p', { className: 'err' }), ok = el('button', { className: 'main', textContent: 'Save' });
    const f = el('form', { noValidate: true }, el('label', { htmlFor: input.id, textContent: 'Send this link to' }), input, err, ok);
    f.onsubmit = async e => { e.preventDefault(); err.textContent = ''; ok.disabled = true; try { l = { ...l, ...await ask('/api/links/' + encodeURIComponent(l.code), { method: 'PATCH', key, body: { url: input.value } }) }; about(); panel.replaceChildren(el('p', { textContent: 'Saved. The short link goes to the new address from now on.' })); open = null; } catch (x) { err.textContent = x.message; ok.disabled = false; } }; return [f];
  });
  const secret = show('secret', async () => { const url = `${location.origin}/links#${encodeURIComponent(l.code)}.${key}`; const b = btn('Copy private link', () => copy(url, b)); return [el('p', { textContent: 'Open the private link on another device to add this short link to its list. Anyone who has it can change or delete the link, so share it with care.' }), el('p', {}, b)]; });
  const gone = show('delete', async () => { const yes = btn('Delete for good', async () => { yes.disabled = true; try { await ask('/api/links/' + encodeURIComponent(l.code), { method: 'DELETE', key }); store.drop(l.code); node.remove(); if (!store.get().length) mine(); } catch (x) { panel.textContent = x.message; } }); return [el('p', { textContent: `${bare(nice(l.short))} will stop working, and its clicks will be erased. This cannot be undone.` }), el('p', {}, yes)]; });
  const c = btn('Copy', () => copy(l.short, c));
  node.append(el('div', { className: 'top' }, el('h2', {}, el('a', { href: l.short + '+', textContent: bare(nice(l.short)) })), total), to, el('div', { className: 'acts' }, c, btn('Clicks', stats), btn('QR code', show('qr', async () => { const b = el('div'); await drawQR(b, l.short, l.code); return [b]; })), btn('Change', change), btn('Private link', secret), btn('Delete', gone)), panel);
  node.stats = stats; return node;
}
async function mine() {
  let want = ''; try { want = decodeURIComponent(location.hash.slice(1)); } catch { /* not ours */ }
  const m = want.match(/^(.+)\.([A-Za-z0-9]{24})$/); if (m) { store.add(m[1], m[2]); want = m[1]; history.replaceState(null, '', '/links#' + encodeURIComponent(want)); }
  const all = store.get(), box = $('list'); if (!all.length) { box.replaceChildren(el('p', {}, 'Links you make will be listed here. ', el('a', { href: '/', textContent: 'Shorten your first link' }), '.')); return; }
  if (want) all.sort((a, b) => (b.code === want) - (a.code === want));
  let from = 0; const next = async () => {
    const part = all.slice(from, from += 40); let d; try { d = await ask('/api/mine', { body: { links: part } }); } catch (x) { say(x.message); return; }
    if (box.lastChild?.nodeName === 'BUTTON') box.lastChild.remove();
    for (const x of part) { const l = d.links.find(l => l.code === x.code); if (!l) continue; const n = item(l, x.key); box.append(n); if (x.code === want) n.stats(); }
    if (!box.children.length) box.textContent = 'These links have been deleted.'; if (from < all.length) box.append(el('button', { type: 'button', textContent: 'Show more', onclick: next }));
  }; box.replaceChildren(); next();
}

function report() {
  const f = $('report'); try { const c = decodeURIComponent(location.hash.slice(1)); if (c) $('code').value = START + '/' + c; } catch { /* leave empty */ }
  f.onsubmit = async e => { e.preventDefault(); say(); const b = f.querySelector('button'); b.disabled = true; try { await ask('/api/report', { body: { code: $('code').value, why: $('why').value } }); f.replaceWith(el('p', { textContent: 'Report sent. Thank you for looking out for others.' })); } catch (x) { say(x.message); b.disabled = false; } };
}

function admin() {
  const f = $('admin'), draw = d => $('list').replaceChildren(el('p', { className: 'dim', textContent: `${num(d.links)} links, ${clicks(d.clicks)}. Reported links come first.` }), ...d.list.map(l => {
    const b = el('button', { type: 'button', textContent: l.state ? 'Resume' : 'Pause', onclick: () => run(l.state ? 'resume' : 'pause', l.code) });
    return el('article', { className: 'item' }, el('div', { className: 'top' }, el('h2', {}, el('a', { href: l.short + '+', textContent: bare(nice(l.short)) })), el('strong', { textContent: l.state ? 'Paused' : l.reports ? `${l.reports} reported` : '' })), el('p', { className: 'to', textContent: l.url }), l.why ? el('p', { className: 'to', textContent: 'Reports: ' + l.why }) : null, el('div', { className: 'acts' }, b, l.reports && !l.state ? el('button', { type: 'button', textContent: 'Clear reports', onclick: () => run('resume', l.code) }) : null));
  }));
  const run = async (act, code) => { say(); try { draw(await ask('/api/admin', { body: { key: $('key').value, act, code } })); } catch (x) { say(x.message); } };
  f.onsubmit = e => { e.preventDefault(); run('list'); };
}

({ home, links: mine, report, admin })[page]?.();
addEventListener('hashchange', () => { if (page === 'links') mine(); });
