// Sends one message, as plain text and as a dressed page, through a mail server, over TLS, signed in with an app password.
import C from './config.js';
const enc = new TextEncoder();
export const mailOn = env => !!(env.SMTP_USER && env.SMTP_PASS);

export async function send(env, to, { subject, text, html }) {
  const { connect } = await import('cloudflare:sockets');
  const user = env.SMTP_USER.trim(), pass = env.SMTP_PASS.trim().replace(/^(\S{4}) (\S{4}) (\S{4}) (\S{4})$/, '$1$2$3$4'); // Google shows app passwords with spaces that are not part of them
  const from = (env.SMTP_FROM || user).trim(), dec = new TextDecoder(), mark = 'kurukku-' + crypto.randomUUID(); let heard = '', timer;
  const socket = connect({ hostname: env.SMTP_HOST || C.mailHost, port: Number(env.SMTP_PORT) || 465 }, { secureTransport: env.TEST_MAIL ? 'off' : 'on', allowHalfOpen: false });
  const w = socket.writable.getWriter(), r = socket.readable.getReader();
  const hear = async ok => { // a reply can take several lines; the last has a space after its number
    for (;;) {
      const m = heard.match(/^(?:\d{3}-.*\r\n)*(\d{3})(?: .*)?\r\n/);
      if (m) { heard = heard.slice(m[0].length); if (m[1][0] !== ok) throw Error('mail server said ' + m[0].trim().slice(0, 200)); return; }
      const { value, done } = await r.read(); if (done) throw Error('mail server closed the connection'); heard += dec.decode(value, { stream: true });
    }
  };
  const say = (line, ok) => w.write(enc.encode(line + '\r\n')).then(() => hear(ok));
  const talk = async () => {
    await hear('2'); await say('EHLO ' + C.main, '2');
    await say('AUTH PLAIN ' + btoa(String.fromCharCode(...enc.encode(`\0${user}\0${pass}`))), '2');
    await say(`MAIL FROM:<${from}>`, '2'); await say(`RCPT TO:<${to}>`, '2'); await say('DATA', '3');
    await say([`From: Kurukku <${from}>`, `To: <${to}>`, `Reply-To: ${C.group} <${C.email}>`, `Subject: ${subject}`, `Date: ${new Date().toUTCString().replace('GMT', '+0000')}`, `Message-ID: <${crypto.randomUUID()}@${C.main}>`,
      'Auto-Submitted: auto-generated', 'MIME-Version: 1.0', `Content-Type: multipart/alternative; boundary="${mark}"`, '',
      ...[['plain', text], ['html', html]].flatMap(([kind, body]) => ['--' + mark, `Content-Type: text/${kind}; charset=utf-8`, 'Content-Transfer-Encoding: 8bit', '', body.replace(/\r?\n/g, '\r\n').replace(/^\./gm, '..')]), `--${mark}--`, '.'].join('\r\n'), '2');
    await w.write(enc.encode('QUIT\r\n')).catch(() => {});
  };
  try { await Promise.race([talk(), new Promise((_, no) => { timer = setTimeout(() => no(Error('mail server took too long')), 15000); })]); }
  finally { clearTimeout(timer); socket.close().catch(() => {}); }
}
