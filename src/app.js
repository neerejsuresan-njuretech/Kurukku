// What runs in the visitor's browser.
import { adFree as AD, seconds as WAIT, short as START } from './shared.js';

const $ = id => document.getElementById(id), { page, in: user, on, pay } = document.body.dataset; // user is the signed-in email, or empty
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
      const kept = made.key ? store.add(made.code, made.key) : true, short = bare(made.short);
      cap(made.code); $('got').textContent = short; $('to').textContent = 'Goes to ' + (bare(made.url).length > 90 ? bare(made.url).slice(0, 90) + '…' : bare(made.url)) + (kept ? '' : '. This browser is not saving data, so the link cannot be changed later.');
      $('ads').replaceChildren(...made.left === null ? [] : made.left ? [`Opens straight away. ${num(made.left)} ad-free clicks left.`] : [`People see one of Njure Group\u2019s sites for ${WAIT} seconds first. `, el('a', { href: '/ad-free', textContent: `Skip that, ₹1 for ${AD.clicks} clicks` }), '.']);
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
  const gone = show('delete', async () => { const yes = btn('Delete for good', async () => { yes.disabled = true; try { await ask('/api/links/' + encodeURIComponent(l.code), { method: 'DELETE', key }); if (key) store.drop(l.code); node.remove(); if (!$('list').querySelector('.item')) mine(); } catch (x) { panel.textContent = x.message; } }); return [el('p', { textContent: `${bare(nice(l.short))} will stop working, and its clicks will be erased. This cannot be undone.` }), el('p', {}, yes)]; });
  const c = btn('Copy', () => copy(l.short, c));
  node.append(el('div', { className: 'top' }, el('h2', {}, el('a', { href: l.short + '+', textContent: bare(nice(l.short)) })), total), to, el('div', { className: 'acts' }, c, btn('Clicks', stats), btn('QR code', show('qr', async () => { const b = el('div'); await drawQR(b, l.short, l.code); return [b]; })), btn('Change', change), key ? btn('Private link', secret) : null, btn('Delete', gone)), panel);
  node.stats = stats; return node;
}
const goTo = path => { location.href = path; };
const plain = (textContent, onclick, className = '') => el('button', { type: 'button', textContent, onclick, className });

function mine() {
  let want = ''; try { want = decodeURIComponent(location.hash.slice(1)); } catch { /* not ours */ }
  const m = want.match(/^(.+)\.([A-Za-z0-9]{24})$/); if (m) { store.add(m[1], m[2]); want = m[1]; history.replaceState(null, '', '/links#' + encodeURIComponent(want)); }
  const held = el('div'), here = el('div'), local = store.get(); $('list').replaceChildren(held, here); say();
  $('where').replaceChildren(...user ? [`In your account, ${user}. Sign in with this email on any device to see them.`] : ['This list is kept in this browser only. ', ...on ? [el('a', { href: '/account', textContent: 'Sign in' }), ' to see your links on every device.'] : ['To use a link on another device, open it here and copy its private link.']]);
  if (user) account(held, local.some(x => x.code === want) ? '' : want);
  if (local.length) inBrowser(here, local, want); else if (!user) here.append(el('p', {}, 'Links you make will be listed here. ', el('a', { href: '/', textContent: 'Shorten your first link' }), '.'));
}

async function account(box, want) { // every link the account holds
  const find = el('input', { type: 'search', id: 'find', autocomplete: 'off', oninput: () => { clearTimeout(find.t); find.t = setTimeout(() => load(true), 300); } }), sort = el('select', { id: 'sort', onchange: () => load(true) }, el('option', { value: 'new', textContent: 'Newest' }), el('option', { value: 'clicks', textContent: 'Most clicks' }));
  const top = el('div'), tools = el('div', { className: 'tools', hidden: true }, el('div', {}, el('label', { htmlFor: 'find', textContent: 'Find a link' }), find), el('div', {}, el('label', { htmlFor: 'sort', textContent: 'Show first' }), sort)), rows = el('div'); let from = 0, turn = 0;
  const load = async fresh => {
    const now = ++turn; if (fresh) from = 0; let d;
    try { d = await ask('/api/links?' + new URLSearchParams({ from, sort: sort.value, find: find.value.trim(), first: want }), { method: 'GET' }); } catch (x) { if (x.status === 401) goTo('/account'); else say(x.message); return; }
    if (now !== turn) return; if (fresh) rows.replaceChildren(); else if (rows.lastChild?.nodeName === 'BUTTON') rows.lastChild.remove();
    if (d.all) { tools.hidden = d.all.links < 2; top.replaceChildren(!d.all.links ? '' : el('p', { className: 'sums', textContent: `${num(d.all.links)} ${d.all.links === 1 ? 'link' : 'links'}, ${clicks(d.all.clicks)}` }), ...d.all.clicks ? [el('div', { className: 'panel' }, chart(d.all))] : []); }
    for (const l of d.links) { const n = item(l); rows.append(n); if (l.code === want) { n.stats(); want = ''; } }
    if (!rows.children.length) rows.append(el('p', {}, ...find.value.trim() ? ['No link matches that.'] : ['No links in your account yet. ', el('a', { href: '/', textContent: 'Shorten a link' }), '.']));
    from += d.links.length; if (d.more) rows.append(plain('Show more', () => load(false)));
  };
  box.replaceChildren(top, tools, rows); await load(true);
}

function inBrowser(box, all, want) { // links made here without an account
  if (user) {
    const add = plain('Add to my account', async () => { add.disabled = true; try { for (let i = 0; i < all.length; i += 40) (await ask('/api/claim', { body: { links: all.slice(i, i + 40) } })).codes.forEach(c => store.drop(c)); mine(); } catch (x) { say(x.message); add.disabled = false; } }, 'main');
    box.append(el('h2', { className: 'sub', textContent: 'Only in this browser' }), el('p', { textContent: `${all.length === 1 ? 'This link was' : 'These links were'} made here without your account. Add ${all.length === 1 ? 'it' : 'them'} to see ${all.length === 1 ? 'it' : 'them'} on every device. Any private links you copied for ${all.length === 1 ? 'it' : 'them'} will stop working.` }), el('p', {}, add));
  }
  if (want) all.sort((a, b) => (b.code === want) - (a.code === want));
  const rows = el('div'); box.append(rows); let from = 0;
  const next = async () => {
    const part = all.slice(from, from += 40); let d; try { d = await ask('/api/mine', { body: { links: part } }); } catch (x) { say(x.message); return; }
    if (rows.lastChild?.nodeName === 'BUTTON') rows.lastChild.remove();
    for (const x of part) { const l = d.links.find(l => l.code === x.code); if (!l) { store.drop(x.code); continue; } const n = item(l, x.key); rows.append(n); if (x.code === want) n.stats(); }
    if (from < all.length) rows.append(plain('Show more', next)); else if (!rows.children.length) { if (user) box.replaceChildren(); else rows.textContent = 'These links were deleted, or moved into an account.'; }
  }; next();
}

/* ---- signing in and the profile ---- */
function signIn() {
  if (user) return me(); let email = '', busy;
  if (!on) { $('ask').hidden = true; $('lead').textContent = 'Signing in is not switched on yet. You can still make links without an account.'; return; }
  const get = async (form, label, fn) => { if (busy) return; busy = true; say(); const b = form.querySelector('.main'), was = b.textContent; b.disabled = true; b.textContent = label; try { await fn(); } catch (x) { say(x.message); } b.disabled = false; b.textContent = was; busy = false; };
  const mail = () => get($('ask').hidden ? $('enter') : $('ask'), 'Sending', async () => {
    email = (await ask('/api/login', { body: { email: email || $('email').value } })).email;
    $('ask').hidden = true; $('enter').hidden = false; $('head').textContent = 'Check your email'; $('lead').textContent = `A 6-digit code is on its way to ${email}. It works for 10 minutes. If it does not arrive, look in spam.`; $('otp').value = ''; $('otp').focus();
  });
  $('ask').onsubmit = e => { e.preventDefault(); email = ''; mail(); }; $('again').onclick = mail;
  $('other').onclick = () => { say(); email = ''; $('enter').hidden = true; $('ask').hidden = false; $('head').textContent = 'Sign in'; $('lead').textContent = 'Enter your email and Kurukku sends you a 6-digit code.'; $('email').focus(); };
  $('enter').onsubmit = e => { e.preventDefault(); get($('enter'), 'Signing in', async () => { await ask('/api/verify', { body: { email, code: $('otp').value } }); goTo('/links'); await new Promise(() => {}); }); };
}

async function me() {
  $('ask').hidden = true; $('head').textContent = 'Profile'; $('lead').hidden = true; const box = $('me'); let d;
  try { d = await ask('/api/me', { method: 'GET' }); } catch (x) { if (x.status === 401) location.reload(); else say(x.message); return; }
  const day = t => date(t * 1000, { year: 'numeric', timeZone: undefined }), row = (k, v) => [el('dt', { textContent: k }), el('dd', { textContent: v })];
  const name = el('input', { id: 'who', value: d.name, maxLength: 60, autocomplete: 'name' }), save = el('button', { className: 'main', textContent: 'Save name' });
  const form = el('form', { className: 'box', noValidate: true, onsubmit: async e => { e.preventDefault(); say(); save.disabled = true; try { name.value = (await ask('/api/me', { method: 'PATCH', body: { name: name.value } })).name; save.textContent = 'Saved'; setTimeout(() => { save.textContent = 'Save name'; }, 1800); } catch (x) { say(x.message); } save.disabled = false; } }, el('label', { htmlFor: 'who', textContent: 'Your name' }), name, save);
  const out = which => async () => { try { await ask('/api/logout', { body: { which } }); if (which) me(); else goTo('/'); } catch (x) { say(x.message); } };
  const end = el('div', { className: 'panel', hidden: true }, el('p', { textContent: `This erases your account and ${d.links === 1 ? 'its link' : `all ${num(d.links)} of its links`}, with their clicks. The short links stop working everywhere, printed QR codes too. This cannot be undone.` }), el('p', {}, plain('Delete my account for good', async e => { e.currentTarget.disabled = true; try { await ask('/api/me', { method: 'DELETE' }); goTo('/'); } catch (x) { say(x.message); } })));
  if (!d.links) end.firstChild.textContent = 'This erases your account. This cannot be undone.';
  if (d.left) end.firstChild.textContent += ` You also lose ${num(d.left)} ad-free clicks.`;
  box.replaceChildren(el('dl', { className: 'facts' }, ...row('Email', d.email), ...row('Links', num(d.links)), ...row('Clicks', num(d.clicks)), ...row('Ad-free clicks', num(d.left)), ...row('Since', day(d.created))), el('p', {}, el('a', { href: '/links', textContent: 'See your links' }), ' ', el('a', { href: '/ad-free', textContent: 'Get ad-free clicks' })), form,
    el('h2', { className: 'sub', textContent: 'Signed in on' }), el('ul', { className: 'devices' }, ...d.devices.map(x => el('li', { textContent: `${x.device}, since ${day(x.created)}${x.here ? '. This device.' : ''}` }))),
    el('div', { className: 'acts' }, plain('Sign out', out()), d.devices.length > 1 ? plain('Sign out other devices', out('others')) : null),
    el('h2', { className: 'sub', textContent: 'Delete account' }), el('p', { className: 'dim', textContent: 'Erases your email, name and links.' }), plain('Delete account', () => { end.hidden = !end.hidden; }), end);
}

/* ---- ad-free clicks ---- */
async function adfree() {
  const box = $('buy'), put = (...k) => box.replaceChildren(...k);
  if (!user) return put(on && pay ? el('p', {}, el('a', { href: '/account', textContent: 'Sign in' }), ' to buy, so the clicks are kept in your account.') : el('p', { textContent: 'Ad-free clicks are not on sale yet.' }));
  let d; const load = async () => { try { d = await ask('/api/me', { method: 'GET' }); return true; } catch (x) { say(x.message); return false; } };
  if (!await load()) return; const sum = el('p', { className: 'sums' }), tell = () => { sum.textContent = `${num(d.left)} ad-free clicks left`; }; tell();
  if (!pay) return put(sum, el('p', { textContent: 'Ad-free clicks are not on sale yet.' }));
  const many = el('input', { type: 'number', id: 'many', min: 1, max: AD.most, step: 1, value: 10, inputMode: 'numeric' }), get = el('p', { className: 'dim' }), go = el('button', { className: 'main' }), wait = el('p', { className: 'dim' });
  const n = () => Math.min(AD.most, Math.max(1, Math.floor(many.value) || 1)), show = () => { get.textContent = `${num(n() * AD.clicks)} clicks`; go.textContent = `Pay ₹${num(n())}`; }; many.oninput = show; show();
  const form = el('form', { className: 'box', noValidate: true, onsubmit: e => { e.preventDefault(); try { sessionStorage.setItem('left', d.left); } catch { /* only used to notice the change */ } goTo(`${AD.page}?packs=${n()}&kurukku_code=${d.id}`); } }, el('label', { htmlFor: 'many', textContent: 'Rupees to pay' }), el('div', { className: 'pays' }, ...AD.packs.map(p => plain('₹' + p, () => { many.value = p; show(); }))), many, get, go);
  put(sum, wait, form, el('p', { className: 'dim', textContent: `Your Kurukku code is ${d.id}. It is filled in on the payment page for you.` }));
  let old = null; try { old = sessionStorage.getItem('left'); } catch { /* no storage */ } if (old === null || d.left > +old) { if (old !== null) { wait.textContent = 'Payment received. Your links now open straight away.'; sessionStorage.removeItem('left'); } return; }
  wait.textContent = 'If you have just paid, your clicks show here in a minute.';
  for (let i = 0; i < 40; i++) { await new Promise(r => setTimeout(r, 4000)); if (!await load()) return; if (d.left > +old) { tell(); wait.textContent = 'Payment received. Your links now open straight away.'; try { sessionStorage.removeItem('left'); } catch { /* no storage */ } return; } }
  wait.textContent = `Paid, but no clicks yet? Write to info@njuregroup.in with your payment ID.`;
}

function report() {
  const f = $('report'); try { const c = decodeURIComponent(location.hash.slice(1)); if (c) $('code').value = START + '/' + c; } catch { /* leave empty */ }
  f.onsubmit = async e => { e.preventDefault(); say(); const b = f.querySelector('button'); b.disabled = true; try { await ask('/api/report', { body: { code: $('code').value, why: $('why').value } }); f.replaceWith(el('p', { textContent: 'Report sent. Thank you for looking out for others.' })); } catch (x) { say(x.message); b.disabled = false; } };
}

function admin() {
  const f = $('admin'), draw = d => $('list').replaceChildren(el('p', { className: 'dim', textContent: `${num(d.links)} links, ${clicks(d.clicks)}. Reported links come first.` }), ...d.list.map(l => {
    const b = el('button', { type: 'button', textContent: l.state ? 'Resume' : 'Pause', onclick: () => run(l.state ? 'resume' : 'pause', l.code) });
    return el('article', { className: 'item' }, el('div', { className: 'top' }, el('h2', {}, el('a', { href: l.short + '+', textContent: bare(nice(l.short)) })), el('strong', { textContent: l.state ? 'Paused' : l.reports ? `${l.reports} reported` : '' })), el('p', { className: 'to', textContent: l.url + (l.owner ? ' (made by ' + l.owner + ')' : '') }), l.why ? el('p', { className: 'to', textContent: 'Reports: ' + l.why }) : null, el('div', { className: 'acts' }, b, l.reports && !l.state ? el('button', { type: 'button', textContent: 'Clear reports', onclick: () => run('resume', l.code) }) : null));
  }));
  const run = async (act, code) => { say(); try { draw(await ask('/api/admin', { body: { key: $('key').value, act, code } })); } catch (x) { say(x.message); } };
  f.onsubmit = e => { e.preventDefault(); run('list'); };
}

({ home, links: mine, account: signIn, adfree, report, admin })[page]?.();
addEventListener('hashchange', () => { if (page === 'links') mine(); });

/* ---- ad spaces: a Google ad replaces our own card when the space is about to be seen, and the card returns if there is none ---- */
if (window.top === window.self && location.hostname === 'kurukku.njuregroup.in' && 'IntersectionObserver' in window) {
  const native = { article: { adFormat: 'fluid', adLayout: 'in-article' }, grid: { adFormat: 'autorelaxed' } };
  const show = box => {
    if (box.dataset.kind === 'grid' && innerWidth < 760) { box.dataset.kind = 'page'; box.dataset.slot = box.dataset.small; } // on phones the grid would be several screens tall
    const own = [...box.childNodes], ins = el('ins', { className: 'adsbygoogle' }), back = () => { if (box.contains(ins)) box.replaceChildren(...own); };
    Object.assign(ins.dataset, { adClient: box.dataset.client, adSlot: box.dataset.slot, ...(native[box.dataset.kind] || { fullWidthResponsive: 'false' }) }); box.classList.add('live'); box.replaceChildren(el('small', { textContent: 'Advertisement' }), ins);
    new MutationObserver(() => { if (ins.dataset.adStatus === 'unfilled') back(); }).observe(ins, { attributes: true });
    setTimeout(() => { if (!ins.dataset.adStatus && !ins.firstElementChild) back(); }, 8000);
    try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch { back(); }
  };
  const near = new IntersectionObserver(list => list.forEach(x => { if (x.isIntersecting) { near.unobserve(x.target); show(x.target); } }), { rootMargin: '200px' });
  document.querySelectorAll('.ad[data-slot]').forEach(b => near.observe(b));
}
