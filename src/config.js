// Everything you are likely to change lives here.
// The short address and the ad-free price are in shared.js.
import { adFree, short } from './shared.js';
export default {
  short, adFree,
  main: 'kurukku.njuregroup.in', // the website
  group: 'Njure Group',
  groupUrl: 'https://njuregroup.in',
  email: 'info@njuregroup.in',
  place: 'Kozhikode, Kerala, India',
  updated: '29 December 2026',
  perHour: 40,        // new links from one network in an hour
  mailHost: 'smtp.gmail.com', // sends sign-in codes. For Zoho use smtp.zoho.in, or set SMTP_HOST in Cloudflare.
  mailsPerDay: 300,   // sign-in codes in a day, for everyone together. Gmail stops the mailbox sending at about 500.
  signedInDays: 90,   // how long a device stays signed in
  reportsToWarn: 3,   // after this many reports, visitors see where a link goes before it opens
  keep: [0, 1, 7, 30, 90, 365], // days a link can last. 0 is for good.
  // Free links show these for a few seconds before they open. Three are picked each time.
  house: { domain: 'njuregroup.in', seconds: 5, show: 3, ads: [
    { name: 'Kadalas', text: '30 free PDF and photo tools. Your files stay on your device.', url: 'https://kadalas.njuregroup.in' },
    { name: 'Funzone', text: '45 free games to play alone or with friends.', url: 'https://funzone.njuregroup.in' },
    { name: 'Ludo with friends', text: 'Open a table, send the link and roll.', url: 'https://ludo.njuregroup.in' },
    { name: 'Dozo', text: 'Rent what you need, or find a helper nearby. Open trial.', url: 'https://dozo.njuregroup.in' },
    { name: 'Vastrathalam', text: 'Kerala handlooms and Kasavu sarees, online.', url: 'https://vastrathalam.njuregroup.in' },
    { name: 'SCRIBBLE-IT', text: 'Free, open-source IT service management.', url: 'https://scribbleit.njuregroup.in' },
  ] },
  // Names nobody can take for a short link.
  reserved: 'admin api www app login help support report privacy terms refunds ad-free ads links account profile signin signup home about contact kurukku njure njuregroup njuretech dozo kadalas ludo funzone scribbleit vastrathalam play neerej'.split(' '),
  // Links from these are already short, and hide where they lead.
  shorteners: 'bit.ly tinyurl.com goo.gl t.co ow.ly is.gd v.gd buff.ly cutt.ly rb.gy shorturl.at tiny.cc rebrand.ly t.ly s.id bitly.com adf.ly shorte.st lnkd.in'.split(' '),
};
