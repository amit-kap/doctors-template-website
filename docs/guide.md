# Doctor clinic website template

A white-label website for a doctor's private clinic in Israel. Hebrew only (RTL), one design, built to Israeli accessibility law.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:4321.

## The layout

One design (v2), drawn in Duet: `docs/v2-build.md`. The home page is `src/templates/v2/Home.astro`; every other page passes data to `src/templates/v2/Inner.astro`.

## Make a site for a clinic

1. **`src/site.config.ts`**: fill the site address, phones, accessibility contact and physical access.
2. **`src/content/he.ts`** and **`src/content/he-topics.ts`**: every text on the site. TypeScript flags anything missing.
3. **Photos**: put the clinic's own photos, full size (JPEG, PNG or WebP, 1280px wide or more), in `src/assets/photos/` and name the files in the config's `images`. The build makes the WebP sizes each screen needs. Alt texts go in `he.ts` → `images`. The header and share image is `doctor.portrait`.
4. **Form**: set `contact.formEndpoint` (`/api/appointment` emails the clinic from our own Cloudflare function, see README; or Formspree, Web3Forms or your own API), or `contact.bookingUrl` to link to the clinic's own booking system (Israeli options: Medform, Klinix, Tipulog; name it in `contact.bookingProvider`). Every book button then opens it in a new window; embeds are not recommended because their accessibility is unverified. With neither, book buttons go to our request form, which opens an email draft.
5. **Check**: `npm run check:launch`. It fails on leftover demo values and warns on wording the advertising rules forbid.
6. **Build**: `npm run build` → static files in `dist/`, ready for any static host. `public/_headers` sets caching and security headers on Cloudflare Pages.

Optional: a brand colour in `site.brand.primary` (keep 4.5:1 contrast with white).

## Accessibility (IS 5568)

The law: Equal Rights for Persons with Disabilities (Accessibility Adjustments for Service) Regulations 2013, regulation 35. Websites must meet IS 5568 at level AA, which is based on WCAG 2.0 ([Commission guide](https://www.gov.il/he/pages/website_accessibility), [FAQ](https://www.gov.il/he/pages/website_accessibility_faq)). This template is built to WCAG 2.2 AA, a superset.

Built in:

- `lang` and `dir` on every page; logical CSS so one stylesheet serves RTL and LTR.
- Skip link, landmarks, one `h1` per page, visible focus, 44px targets.
- Text contrast 4.5:1 or more.
- Reflows at 320px and at 200% text with no horizontal scroll; respects reduced motion.
- Accessible form: labels, text errors tied to fields, error summary, no CAPTCHA.
- Accessibility statement page with the reg. 35ה contents, linked from the header, footer and panel.
- Clear "accessible site" indication: a footer badge and a header link to the accessibility statement, which also opens the display-settings panel.
- A native accessibility panel (text size, contrast, greyscale, links, readable font, spacing, stop motion, focus). No third-party overlay: the Commission says toolbars are optional and never replace real compliance.

Verified by `npm test`, in Chromium and WebKit (Safari's engine), on every page: axe-core (WCAG A/AA) at three widths, keyboard-only use, text at 200%, and a 320px screen with no text cut off.

Still needed before launch (manual):

- Screen reader pass: NVDA or JAWS on Windows, VoiceOver on iOS, TalkBack on Android. The statement says this is not done yet; update `statement.tested` after it.
- Fill the real accessibility contact and the clinic's physical access details.
- Have an accessibility professional review the live site, and a lawyer confirm exemptions, privacy duties and the specialist title.

## Advertising rules for doctors

Physicians Regulations (Prohibited Advertising) 2008 ([Nevo](https://www.nevo.co.il/law_html/law00/73265.htm)). The template leaves out what they forbid:

- No testimonials or patient letters, no before/after photos, no patient images.
- No prices, discounts or success rates.
- No praise of the doctor's own skill and no comparisons.
- "מומחה/מומחית" only with an approved specialist title.

License numbers are not shown: Ory asked to hide them.

## Privacy (Amendment 13)

The form collects only name, phone, topic and preferred time, with a notice and consent at the point of collection. There is no health field. The site sets no cookies and loads no advertising trackers; only the accessibility settings are stored in the browser. The one optional measuring tool is Cloudflare Web Analytics (cookieless): Cloudflare adds it to the live site, and with `analytics.cloudflare` on the privacy page says so (`he.ts` reads the setting). Change `pageUpdated.privacy` with it.

## Files

```
src/site.config.ts      one file per clinic: data, images
src/content/            all text (he.ts, he-topics.ts)
src/templates/v2/       home page, and the inner page layout with its data (pages.ts)
src/components/v2/      header, footer, corner buttons, home sections, inner page parts, form, shapes
src/components/         accessibility panel, image, WhatsApp and Waze icons
src/styles/v2/          design tokens and fonts; motion
src/styles/base.css     reset, element defaults, focus
src/styles/a11y.css     accessibility modes (data-a11y-* on <html>)
src/scripts/            motion script
src/pages/              one router for every page, 404, robots.txt, sitemap.xml, llms.txt
src/seo.ts              JSON-LD (schema.org) for every indexed page
public/_headers         caching and security headers (Cloudflare Pages)
scripts/                launch check, Duet sync
```

Add a language: add it to the `Lang` type and `languages` in the config, then create `src/content/<lang>.ts`. RTL languages (`he`, `ar`) are detected in `src/i18n.ts`.
