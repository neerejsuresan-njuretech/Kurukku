// Everything you are likely to change lives here.
// The short address, the ad-free price and the free wait are in shared.js.
import { adFree, seconds, short } from './shared.js';
export default {
  short, adFree,
  main: 'kurukku.njuregroup.in', // the website
  group: 'Njure Group',
  groupUrl: 'https://njuregroup.in',
  email: 'info@njuregroup.in',
  place: 'Kozhikode, Kerala, India',
  updated: '29 December 2026', updatedOn: '2026-12-29', // the same day, for search engines
  indexNow: 'fe31b8866b4a5b818d9f1202947550fd', // proves to Bing and others that page updates sent with this key come from here. It is public.
  perHour: 40,        // new links from one network in an hour
  mailHost: 'smtp.gmail.com', // sends sign-in codes. For Zoho use smtp.zoho.in, or set SMTP_HOST in Cloudflare.
  mailsPerDay: 300,   // sign-in codes in a day, for everyone together. Gmail stops the mailbox sending at about 500.
  signedInDays: 90,   // how long a device stays signed in
  reportsToWarn: 3,   // after this many reports, visitors see where a link goes before it opens
  keep: [0, 1, 7, 30, 90, 365], // days a link can last. 0 is for good.
  // A free link opens one of these real sites first, picked at random, with a countdown on top.
  // A site only shows if its own headers let https://k.njuregroup.in frame it. Kadalas, Funzone and Dozo do not yet.
  house: { domain: 'njuregroup.in', seconds, sites: [
    { name: 'Ludo with friends', url: 'https://ludo.njuregroup.in/' },
    { name: 'Njure Group', url: 'https://njuregroup.in/' },
    { name: 'Vastrathalam', url: 'https://vastrathalam.njuregroup.in/' },
    { name: 'SCRIBBLE-IT', url: 'https://scribbleit.njuregroup.in/' },
  ] },
  // Google AdSense. `units` are the ad units: page for display, article between text, grid at the end of a page. When Google has no ad, our own card stays.
  // Keep Auto ads off in AdSense: they can cover the page, and could show inside the sites that free links open.
  adsense: { client: 'ca-pub-4218246922780517', units: { page: '9256288193', article: '4705834941', grid: '6658667133' } },
  // Names nobody can take for a short link.
  reserved: 'admin api www app login help support report privacy terms refunds ad-free ads links account profile signin signup home about contact kurukku njure njuregroup njuretech dozo kadalas ludo funzone scribbleit vastrathalam play neerej'.split(' '),
  // Links from these are already short, and hide where they lead.
  shorteners: 'bit.ly tinyurl.com goo.gl t.co ow.ly is.gd v.gd buff.ly cutt.ly rb.gy shorturl.at tiny.cc rebrand.ly t.ly s.id bitly.com adf.ly shorte.st lnkd.in'.split(' '),
};
