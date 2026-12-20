# Doctors template website

> A white-label website for doctors who own a private clinic: brings patients, takes appointment requests, and presents the doctor's bio and credentials.

## Run

```bash
npm run dev
```

Open http://localhost:4321.

How to make a site for a clinic, and the accessibility, advertising and privacy rules it follows: `docs/guide.md`.

## Install

```bash
npm install
```

## Deploy

Push to `main`. Cloudflare builds the site and publishes it, so only approved changes go to `main`; unfinished work stays on a branch. Run `npm run check:launch` first. Settings are in `wrangler.jsonc`.

### Appointment form

`worker/index.ts` emails each request to the clinic through Cloudflare Email Service (free to a verified address). Set it up once in the Cloudflare dashboard, **before** pushing to `main`:

1. The domain is active on the account.
2. Compute > Email Service > Email Sending > Onboard Domain: choose the clinic's domain.
3. Compute > Email Service > Email Routing > Destination Addresses: add the clinic's address. The clinic opens the email it gets and clicks "Verify email address".
4. After publishing, send one request from the live site and check that it arrives, also in spam.

The address is in two places that must match: `contact.email` in `src/site.config.ts` and `destination_address` in `wrangler.jsonc` (`npm run check:launch` compares them). To try it locally without sending email: `npm run build && npx wrangler dev`.

### Search and analytics

1. Search Console: add the domain as a **Domain property** and verify it with the DNS TXT record Google gives (Cloudflare DNS). Or paste the HTML-tag code in `verification.google` (and Bing's in `verification.bing`).
2. In Search Console > Sitemaps, submit `sitemap.xml`.
3. Analytics: Cloudflare dashboard > Web Analytics. With "Automatic setup" Cloudflare adds its cookieless script to the live site, so the code loads nothing (a second script would count every visit twice). `analytics.cloudflare` in `src/site.config.ts` must match the dashboard: it makes the privacy page say that visits are counted. When you change it, **also set `pageUpdated.privacy` to today**.
4. `www` redirects (301) to the address without it: Cloudflare dashboard > the domain > Rules > Redirect Rules.
5. Change a page's date in `pageUpdated` (or the topic's `updated`) whenever its text changes: it is the sitemap's `lastmod`.

The demo on GitHub Pages is separate:

```bash
npm run deploy
```
