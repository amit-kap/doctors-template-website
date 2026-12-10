# Doctor clinic website template

A white-label website for a doctor's private clinic in Israel. Hebrew only (RTL), one layout (Journey), built to Israeli accessibility law.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:4321.

## The layout

**Journey**: a calm premium look, soft colour washes and a scroll-driven first-visit path (reference video in `ref/`). Its home, about, services and appointment pages live in `src/templates/`; the accessibility statement and privacy policy are in `src/views/`.

Landing, Profile and Family were removed on 2026-12-10 (`docs/decisions.md` 5). They are in git history before that date.

## Make a site for a clinic

1. **`src/site.config.ts`**: fill phones, license numbers, hours, address, accessibility contact and physical access.
2. **`src/content/he.ts`** and **`src/content/en.ts`**: every text on the site. TypeScript flags anything missing.
3. **Photos**: put the clinic's own photos in `public/images/` and point `images` in the config at them (`src: '/images/portrait.webp'`, with `width` and `height`). Alt texts go in `he.ts` → `images`. The header logo is `doctor.logo`.
4. **Form**: set `contact.formEndpoint` (Formspree, Web3Forms or your own API), or `contact.bookingUrl` to link to the clinic's own booking system (Israeli options: Medform, Klinix, Tipulog; name it in `contact.bookingProvider`). Every book button then opens it in a new window; embeds are not recommended because their accessibility is unverified. With neither, book buttons go to our request form, which opens an email draft.
5. **Check**: `npm run check:launch`. It fails on leftover demo values and warns on wording the advertising rules forbid.
6. **Build**: `npm run build` → static files in `dist/`, ready for any static host (Netlify, Vercel, Cloudflare Pages).

Optional: a brand colour in `site.brand.primary` (keep 4.5:1 contrast with white).

## Accessibility (IS 5568)

The law: Equal Rights for Persons with Disabilities (Accessibility Adjustments for Service) Regulations 2013, regulation 35. Websites must meet IS 5568 at level AA, which is based on WCAG 2.0 ([Commission guide](https://www.gov.il/he/pages/website_accessibility), [FAQ](https://www.gov.il/he/pages/website_accessibility_faq)). This template is built to WCAG 2.2 AA, a superset.

Built in:

- `lang` and `dir` on every page; logical CSS so one stylesheet serves RTL and LTR.
- Skip link, landmarks, one `h1` per page, visible focus, 44px targets.
- Text contrast 4.5:1 or more in the Journey palette.
- Reflows at 320px and at 200% text with no horizontal scroll; respects reduced motion.
- Accessible form: labels, text errors tied to fields, error summary, no CAPTCHA.
- Accessibility statement page with the reg. 35ה contents, linked from the header, footer and panel.
- Clear "accessible site" indication: a footer badge and a header link to the accessibility statement, which also opens the display-settings panel.
- A native accessibility panel (text size, contrast, greyscale, links, readable font, spacing, stop motion, focus). No third-party overlay: the Commission says toolbars are optional and never replace real compliance.

Verified: axe-core finds 0 WCAG 2.0–2.2 A/AA violations on all 12 pages (6 pages × 2 languages), checked 2026-12-10.

Still needed before launch (manual):

- Screen reader pass: NVDA or JAWS on Windows, VoiceOver on iOS, TalkBack on Android. The statement says these were used, so do them.
- Fill the real accessibility contact and the clinic's physical access details.
- Have an accessibility professional review the live site, and a lawyer confirm exemptions, privacy duties and the specialist title.

## Advertising rules for doctors

Physicians Regulations (Prohibited Advertising) 2008 ([Nevo](https://www.nevo.co.il/law_html/law00/73265.htm)). The template leaves out what they forbid:

- No testimonials or patient letters, no before/after photos, no patient images.
- No prices, discounts or success rates.
- No praise of the doctor's own skill and no comparisons.
- "מומחה/מומחית" only with an approved specialist title.

License numbers, when set in `site.config.ts`, are shown with a link to the [Ministry of Health register](https://www.gov.il/he/service/licensed-medical-practitioners). Ory asked to hide them, so both are `''`.

## Privacy (Amendment 13)

The form collects only name, phone, topic and preferred time, with a notice and consent at the point of collection. There is no health field. The site sets no cookies and loads no trackers; only the accessibility settings are stored in the browser.

## Files

```
src/site.config.ts      one file per clinic: data, images
src/content/he.ts, en.ts all text, one file per language
src/templates/          Journey home, about, services, appointment
src/views/              accessibility statement, privacy policy
src/components/         header, footer, accessibility panel, form, …
src/styles/glaze.css    Glaze (Tailwind) import, then journey-glaze.css
src/styles/journey-glaze.css  the Journey look mapped onto Glaze tokens
src/styles/base.css     defaults (in @layer base), tokens, page layout, header, footer
src/styles/themes.css   the Journey palette and type
src/styles/a11y.css     accessibility modes (data-a11y-* on <html>)
src/pages/[...path].astro  one router: page × language
scripts/prelaunch-check.mjs
```

Add a language: add it to the `Lang` type and `languages` in the config, then create `src/content/<lang>.ts`. RTL languages (`he`, `ar`) are detected in `src/i18n.ts`.
