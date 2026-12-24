# Filthy Dishes: online store

Upcycled vintage china with sweary sayings. The look, copy and motion come from the approved design in
`design/filthy-dishes-maison.html`; its CSS, fonts and dish drawings are reused unchanged.

**Stack:** React + Vite + TypeScript + Tailwind, one Cloudflare Worker (`worker/`) serving the site and API,
D1 for dishes, orders and settings, R2 for photos, Stripe Checkout (CAD) for payments, Resend for email.

| Path | What |
| --- | --- |
| `/` `/shop` `/shop/plates` `/shop/teacups` `/shop/christmas` `/shop/new` `/shop/sale` `/search?q=` | Store |
| `/product/kindly-off` | Product page (swear words are left out of web addresses) |
| `/cart` `/wishlist` `/checkout` `/checkout/success` | Buying |
| `/design-your-own` `/about` `/shipping` `/returns` `/privacy` `/contact` | Pages |
| `/admin` `/admin/orders` `/admin/settings` | Owner admin (password + session) |

## How the important parts work

- **Prices** are read from D1 on the server at checkout. The browser only sends dish ids and custom-dish choices.
- **One of a kind:** starting checkout holds each dish for 40 minutes (the Stripe session expires after 31).
  A second shopper gets "no longer available". The dish is marked **sold only** when the signed Stripe webhook
  `checkout.session.completed` (or `async_payment_succeeded`) arrives. Expired or cancelled sessions release the hold.
- **Tax:** Stripe Tax (`automatic_tax`) using the customer's Canadian shipping address. Turn off in `/admin/settings`.
- **Shipping:** rates are set by the owner in `/admin/settings` (per province, optional free-over amount).
- **Custom orders:** words, dish, flowers, lettering and notes are saved on the order; prices are set in the admin.
- **Emails:** customer confirmation, owner alert per order, and a "shipped" email when the owner marks it shipped.
  Every email is also written to the `email_log` table.
- **Photos:** resized in the browser (long edge 1600px, JPEG) before upload to R2. Photo 1 is the main image,
  photo 2 the hover image. Without photos, the design's drawings are shown.
- **Admin login:** PBKDF2-SHA256 password hash in a secret, 14-day HttpOnly/Secure/SameSite=Strict session cookie,
  8 failed tries per 15 minutes per IP, origin check on every change.
- **Preview mode:** while `LAUNCHED` is `"false"`, every page sends `noindex`, `robots.txt` blocks crawlers, and the
  preview banner shows.

## Run it locally

```bash
npm install
```

```bash
cp .dev.vars.example .dev.vars
```

Put a password hash in `.dev.vars` (`npm run hash-password -- 'a long password'`), keep `DEV_FAKE_STRIPE=1` to use the
local payment stand-in, or add Stripe test keys to use real Stripe test mode.

```bash
npm run db:migrate:local && npm run db:seed:local && npm run db:test-settings:local
```

```bash
npm run dev
```

`seed/dev-test-settings.sql` holds **test-only** prices and a "TEST shipping rate". Never run it against the live database.

To test real Stripe locally, install the Stripe CLI and forward webhooks:

```bash
stripe listen --forward-to localhost:5173/api/stripe/webhook
```

Phone-size end-to-end test (buys a dish, orders a custom dish, adds a dish with a photo in the admin):

```bash
npm run test:e2e
```

## Accounts, keys and secrets to set up

| What | Where | Used for |
| --- | --- | --- |
| Cloudflare account | dash.cloudflare.com | Hosting (Workers), D1, R2. The free plan is enough to start. |
| D1 database `filthy-dishes` | `npx wrangler d1 create filthy-dishes`, paste the id into `wrangler.jsonc` | Dishes, orders, settings |
| R2 bucket `filthy-dishes-photos` | `npx wrangler r2 bucket create filthy-dishes-photos` (enable R2 in the dashboard first) | Photos |
| Domain | Cloudflare dashboard, then a Custom Domain on the Worker | e.g. filthydishes.ca |
| Stripe account (Canada, CAD) | dashboard.stripe.com | Payments |
| `STRIPE_SECRET_KEY` (secret) | Stripe > Developers > API keys (`sk_test_…` first, `sk_live_…` at launch) | Creating checkouts |
| `STRIPE_WEBHOOK_SECRET` (secret) | Stripe > Developers > Webhooks > add endpoint `https://YOUR-DOMAIN/api/stripe/webhook` with events `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired` | Verifying payments |
| Stripe Tax | Stripe > Tax: turn on, set the business address and add the owner's GST/HST (and any PST/QST) registrations | Correct Canadian tax |
| Resend account + verified domain | resend.com: add the domain, add its DNS records in Cloudflare | Sending email |
| `RESEND_API_KEY` (secret) | Resend > API keys | Sending email |
| `ADMIN_PASSWORD_HASH` (secret) | `npm run hash-password -- 'the owner password'` | Owner login |
| `MAIL_FROM`, `OWNER_EMAIL`, `SITE_URL` (vars in `wrangler.jsonc`) | e.g. `Filthy Dishes <orders@filthydishes.ca>`, the owner's inbox, `https://filthydishes.ca` | Email sender, order alerts, links |

Set each secret with:

```bash
npx wrangler secret put STRIPE_SECRET_KEY
```

(and the same for `STRIPE_WEBHOOK_SECRET`, `RESEND_API_KEY`, `ADMIN_PASSWORD_HASH`). Never set `DEV_FAKE_STRIPE` in production.

## Deploy

```bash
npx wrangler login
```

```bash
npm run db:migrate:remote
```

```bash
npm run db:seed:remote
```

(sample dishes, only while previewing)

```bash
npm run deploy
```

Then in `/admin/settings` enter the real custom prices, shipping rates and the shipping, returns, privacy and
contact text, and add the real dishes with photos in `/admin`.

## Launch day (only when the owner says so)

1. Remove the sample dishes: `npm run launch:remove-samples`
2. In `wrangler.jsonc` set `"LAUNCHED": "true"` (removes the preview banner, `noindex` and the robots block).
3. Swap `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` for the live-mode values (live webhook endpoint).
4. `npm run deploy`
