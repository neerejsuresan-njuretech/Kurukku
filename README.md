# Kurukku

Short links with names, QR codes and click counts. By Njure Group.
Website: https://kurukku.njuregroup.in. Short links: https://k.njuregroup.in/name

## Change something

- **Limits, email, reserved names, how long links last:** `src/config.js`
- **Words and pages:** `src/pages.js`
- **Looks:** `src/app.css`. **What runs in the browser:** `src/app.js`
- **Links, counts, reports, checks:** `src/worker.js`

## Run and publish

```
npm install
npm test               # builds, then runs the checks on this computer
npx wrangler deploy    # builds and publishes
```

With Cloudflare's Git connection, set the deploy command to `npx wrangler deploy`.

## Admin page

`/admin` lists reported links first and can pause any link. It is off until you add a key:
Cloudflare, Workers & Pages, kurukku, Settings, Variables and Secrets. Type **Secret**, name `ADMIN_KEY`,
value of 12 characters or more. Never put it in this repository.

## How misuse is limited

- Each new link's website is looked up with Cloudflare's resolver that blocks malware and phishing (1.1.1.2),
  and again once a day while the link is used. If the lookup does not answer, the link is allowed.
- 40 new links an hour from one network.
- After reports from 3 networks, visitors see where the link goes before it opens.

## Cost

It runs on Cloudflare's free plan: 100,000 Worker requests a day, shared by all Workers on the account.
Every opened short link is one request and writes one row to the D1 database `kurukku`
(tables in `schema.sql`; they already exist on the live database).

## Libraries

Overpass (OFL) and qrcode-generator (MIT), passed on from jsDelivr at fixed versions.
