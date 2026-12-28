// Everything you are likely to change lives here.
export const short = 'k.njuregroup.in'; // the start of every short link. Changing it breaks links already shared.
export default {
  short,
  main: 'kurukku.njuregroup.in', // the website
  group: 'Njure Group',
  groupUrl: 'https://njuregroup.in',
  email: 'info@njuregroup.in',
  place: 'Kozhikode, Kerala, India',
  updated: '29 December 2026',
  perHour: 40,        // new links from one network in an hour
  reportsToWarn: 3,   // after this many reports, visitors see where a link goes before it opens
  keep: [0, 1, 7, 30, 90, 365], // days a link can last. 0 is for good.
  // Names nobody can take for a short link.
  reserved: 'admin api www app login signin account help support report privacy terms links home about contact kurukku njure njuregroup njuretech dozo kadalas ludo funzone scribbleit vastrathalam play neerej'.split(' '),
  // Links from these are already short, and hide where they lead.
  shorteners: 'bit.ly tinyurl.com goo.gl t.co ow.ly is.gd v.gd buff.ly cutt.ly rb.gy shorturl.at tiny.cc rebrand.ly t.ly s.id bitly.com adf.ly shorte.st lnkd.in'.split(' '),
};
