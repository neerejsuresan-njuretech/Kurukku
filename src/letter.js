// The sign-in email, dressed like the website: the green field, the yellow-capped kilometre stone and the road.
// Mail apps only understand old HTML, so this is tables with the styles written on each part. Keep every line short: mail servers refuse lines over 998 characters.
import C from './config.js';
const home = 'https://' + C.main;
export const logo = 'iVBORw0KGgoAAAANSUhEUgAAAGAAAABgBAMAAAAQtmoLAAAAMFBMVEVMaXEVJRoVJRsVJhoVJRoVJRwWJhv/wg7///+Kko3InRFYUhcpMxmoiBLrtQ+BbRV2X7BBAAAABnRSTlMA47iYazcUoCLAAAAACXBIWXMAAAsTAAALEwEAmpwYAAABeklEQVRYw2NgGAVkAmfFNCAQMiFSeZBYGhQkqhKj3jANCQgTVq+WhgKSAkhTD9SBX71bGgZIwaeeEaIm+++653Wv7m+D8ARwq2cFK8j5VQ4F64+BBQLwOyh7eTkcVG3D6yhmdPUwHQY4NJiB3HO9HAXUglyVjMeCfeVo4DVuK0A+yC3HANdw+QIURDnLMTVUHcMRUGxA8VPlWMAaoEQCFg1i2C2AWJGIqZ4FaE5WOVawDCjlgNVF17FrqMXqJmAyzS7HAbZhS7RAU87h0vAGKImungm3iyBuUsD0Ak4Xgd2UgJmOsnBrWIaZnoCxsB23hmqMmACli+W4NVRhpA6gn3PK8YBj6L4GZuZ8fBq+oWdtNrx+Bvs6AT0vpOPTUIaeJ8zwBhI4mJLRU9J3fBrq0VOTGJ6EAU0ciehJbzk+DVXoyQ/If45PQx01NJTjBVg0EASjGoD8DrxgVMOQ0NAJitkZoxpGNYxqGNUweDSMlt64NIw2TghqGEwAAMLCQRJ335DxAAAAAElFTkSuQmCC'; // the site's icon as a 96px PNG, because Gmail does not show SVG
const FONT = "font-family:Overpass,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const table = 'role="presentation" border="0" cellpadding="0" cellspacing="0"';

export const letter = code => ({
  subject: `${code} is your Kurukku sign-in code`,
  text: `Your sign-in code for Kurukku is ${code}

Type it on the page where you asked for it: ${home}/account
It works for 10 minutes.

Nobody from ${C.group} will ever ask you for this code. If you did not try to sign in, ignore this email and nothing will happen.

Kurukku, by ${C.group}
${home}
`,
  html: `<!doctype html>
<html lang="en-IN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark">
<meta name="format-detection" content="telephone=no,date=no,address=no,email=no,url=no">
<title>Your Kurukku sign-in code</title>
<style>
@media (prefers-color-scheme:dark){
.k-page{background:#121a12!important}.k-field{background:#22381a!important}.k-soft{background:#1c281b!important}
.k-ink{color:#eef4e4!important}.k-dim{color:#b1c2a8!important}.k-link{color:#b9dd78!important}
.k-line{border-color:#3a4d36!important}.k-road{background:#0b0e0c!important}.k-dash{border-color:#ffc20e!important}
}
</style></head>
<body class="k-soft" style="margin:0;padding:0;background:#f0f6e2">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all">It works for 10 minutes. Type it on the page where you asked for it.</div>
<table ${table} width="100%" class="k-soft" style="background:#f0f6e2"><tr><td align="center" style="padding:20px 10px">
<table ${table} width="100%" style="max-width:520px;${FONT};color:#16261b">

<tr><td class="k-field" bgcolor="#a9cf46" style="background:#a9cf46;padding:16px 22px 0">
<a href="${home}/" class="k-ink" style="color:#16261b;text-decoration:none">
<img src="${home}/logo.png" width="32" height="32" alt="" style="border:0;vertical-align:middle">
<b class="k-ink" style="color:#16261b;font-size:23px;line-height:32px;vertical-align:middle;padding-left:5px">Kurukku</b>
<span lang="ml" class="k-ink" style="color:#16261b;font-size:16px;line-height:32px;vertical-align:middle;padding-left:4px">കുറുക്ക്</span></a>
</td></tr>

<tr><td align="center" class="k-field" bgcolor="#a9cf46" style="background:#a9cf46;padding:22px 22px 0">
<table ${table} width="256" style="width:256px">
<tr><td align="center" bgcolor="#ffc20e" style="background:#ffc20e;border-radius:128px 128px 0 0;padding:44px 20px 12px;color:#16261b;font-size:17px;line-height:22px;font-weight:600">Your sign-in code</td></tr>
<tr><td align="center" bgcolor="#f7f8f2" style="background:#f7f8f2;padding:22px 4px 24px 10px;color:#16261b;font-size:40px;line-height:46px;font-weight:800;letter-spacing:6px">${code}</td></tr>
</table></td></tr>

<tr><td class="k-road" bgcolor="#34393c" style="background:#34393c;padding:9px 0">
<div class="k-dash" style="border-top:2px dashed #ffffff;font-size:0;line-height:0">&nbsp;</div></td></tr>

<tr><td class="k-page" bgcolor="#ffffff" style="background:#ffffff;padding:28px 22px 26px">
<h1 class="k-ink" style="margin:0;color:#16261b;font-size:25px;line-height:30px;font-weight:800">Type this code to sign in</h1>
<p class="k-ink" style="margin:10px 0 0;color:#16261b;font-size:17px;line-height:26px">Enter it on the page where you asked for it. It works for 10 minutes.</p>
<p class="k-dim k-line" style="margin:20px 0 0;padding:16px 0 0;border-top:2px solid #cfdcc0;color:#4a5b4d;font-size:15px;line-height:23px">Nobody from ${C.group} will ever ask you for this code.
If you did not try to sign in, ignore this email and nothing will happen.</p>
</td></tr>

<tr><td class="k-dim" style="padding:18px 22px 6px;color:#4a5b4d;font-size:14px;line-height:21px">
<b class="k-ink" style="color:#16261b">Kurukku</b> is Malayalam for a shortcut. Made by
<a href="${C.groupUrl}" class="k-link" style="color:#2c5a10">${C.group}</a>, ${C.place}.<br>
<a href="${home}/links" class="k-link" style="color:#2c5a10;line-height:32px">My links</a> &nbsp;
<a href="${home}/privacy" class="k-link" style="color:#2c5a10;line-height:32px">Privacy</a> &nbsp;
<a href="mailto:${C.email}" class="k-link" style="color:#2c5a10;line-height:32px">${C.email}</a>
</td></tr>
</table></td></tr></table></body></html>
`,
});
