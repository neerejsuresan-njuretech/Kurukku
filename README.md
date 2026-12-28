# Kurukku

Short links with names, QR codes and click counts. By Njure Group.
Website: https://kurukku.njuregroup.in. Short links: https://k.njuregroup.in/name

## Change something

- **Limits, email, reserved names, how long links last, the ads:** `src/config.js`
- **Short address, ad-free price:** `src/shared.js`
- **Words and pages:** `src/pages.js`
- **Looks:** `src/app.css`. **What runs in the browser:** `src/app.js`
- **Links, counts, reports, checks:** `src/worker.js`. **Accounts:** `src/account.js`. **Sending email:** `src/mail.js`. **Payments:** `src/pay.js`

## Run and publish

```
npm install
npm test               # builds, then runs the checks on this computer
npx wrangler deploy    # builds and publishes
```

With Cloudflare's Git connection, set the deploy command to `npx wrangler deploy`.

## Accounts and sign-in emails

People sign in with a 6-digit code sent to their email. There are no passwords. Until a mailbox is set, "Sign in" is hidden
and everything else works. In Cloudflare: Workers & Pages, kurukku, Settings, Variables and Secrets. Type **Secret**:

| Name | Value |
| --- | --- |
| `SMTP_USER` | the full email address that sends the codes |
| `SMTP_PASS` | its app password, not its normal password |
| `SMTP_HOST` | only if it is not Gmail or Google Workspace. Zoho India: `smtp.zoho.in` |

Port 465 is used. `SMTP_FROM` (another sender address) and `SMTP_PORT` can be set too. Never put any of these in this repository. The email itself, with its wording and colours, is in `src/letter.js`.
At most 300 codes are sent in a day (`mailsPerDay` in `src/config.js`), so the mailbox stays under Gmail's own limit.

Links made while signed in belong to the account and have no private key. Links made without an account stay in the browser until
the person adds them.

## Ads and ad-free clicks

A free link opens one of Njure Group's real sites for 10 seconds with a countdown on top, then goes on (`house` in `src/config.js`).
A site can only be shown if its headers allow `frame-ancestors https://k.njuregroup.in`. Bots and link previews go
straight through, and so do links to njuregroup.in sites. ₹1 buys an account 100 clicks that skip this.

Buyers pay on a Razorpay **payment page** at `https://pages.razorpay.com/kurukku` (`src/shared.js`). Razorpay then calls
`https://kurukku.njuregroup.in/api/razorpay`, and the clicks appear in the account. No Razorpay API keys are used.

- The page needs a price field named **Packs** at ₹1 with quantity, and a required text field named **Kurukku code**.
  Kurukku fills both in through the link. Do not rename them.
- In Razorpay: Account & Settings, Webhooks. URL `https://kurukku.njuregroup.in/api/razorpay`, events `payment.captured` and
  `refund.processed`, and a secret of your choice. In Cloudflare, add the same value to kurukku as a **Secret** named
  `RAZORPAY_WEBHOOK_SECRET`. Never put it in this repository.
- The ad-free page says "not on sale yet" until that secret and the sign-in mailbox are both set.
- To refund unused clicks, refund ₹1 for each 100 in Razorpay. The balance is corrected by itself.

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
Every opened short link is one request and writes one or two rows to the D1 database `kurukku`
(tables in `schema.sql`, then `accounts.sql` and `ads.sql`; they already exist on the live database).

## Libraries

Overpass (OFL) and qrcode-generator (MIT), passed on from jsDelivr at fixed versions.
