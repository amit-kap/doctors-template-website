# Doctors template website: product brief

## User and problem
A doctor who owns a private clinic in Israel needs a site that brings patients, makes booking easy, presents bio and credentials, and complies with accessibility law. Agencies currently build these on WordPress or Wix, mostly Hebrew only, with third-party accessibility widgets.

## Goal
Turn a new patient's search into a booked first visit; give any patient the fastest way to reach and find the clinic. Success = booking requests and calls. Returning patients: "contact the clinic" is enough (AMIT SAYS).

## First-version outcome
A developer or agent can launch a compliant two-language clinic site in under a day by editing two files.

## Main flow
1. A new patient lands on the home page and sees, above the fold: specialty, one "book a first appointment" button, call/WhatsApp, and the address.
2. Reads about the doctor and the services.
3. Books: phone, WhatsApp, request form or external booking link.
4. Anyone can open the accessibility panel from a fixed corner button on every page (bottom, inline start; added 2026-12-12 at Ory's request), and the statement from the footer. Call and WhatsApp are fixed corner buttons at the bottom, inline end (v2). The footer ends with 80px of free space, so at the end of the page the buttons rest there and cover no text.

## Home page (v2, T56)
Sections in order: hero (label, headline, intro, booking, call and WhatsApp, address, photo in an arch), about the doctor (portrait, statement, button to the about page), treatment areas (four cards, then "more in the clinic"), the first visit as a four-step path, training and experience, parent guides (new: four guide cards), FAQ, location (live map, Waze and Maps buttons, clinic accessibility list) and a closing booking panel. Opening hours are not shown on the home page.

## Included
- One layout, the v2 design. Landing, Profile, Family and Journey were removed.
- Pages: home, about, services, appointment, accessibility statement, privacy policy, 404, plus one page per surgery (`/surgery/<slug>/`) and per parent guide (`/guides/<slug>/`) from the clinic's own texts.
- Hebrew only (RTL), decided 2026-12-10. The i18n code still allows a second language later.
- Optional parts that hide when empty: address notes, the hero label. Opening hours and license numbers are not on the site (Ory asked to hide them).
- Every page has its own search description from its own text, a share image (the doctor's portrait), a canonical address, and a line in `sitemap.xml`; `robots.txt` points to it. The 404 page and `/kit/` are not indexed. Search and AI answers (T67, 2026-12-20): the sitemap gives each page's last text change (`pageUpdated` in `site.config.ts`, `updated` per topic); `robots.txt` welcomes every crawler, AI ones included, except `/api/`; `/llms.txt` lists the pages for AI assistants; every indexed page carries JSON-LD (clinic, doctor, page, breadcrumbs, and the FAQ where the page shows one) built from the same texts; the home page has its own title. Search Console and Bing codes are optional settings. Cloudflare Web Analytics counts visits without cookies, and the privacy page says so. `www` redirects to the address without it.
- Plain HTML and CSS on the site's own tokens (`src/styles/v2/tokens.css`), with a few small scripts; no UI library and no framework in the browser (T66, 2026-12-15).
- Native accessibility panel and statement generated from config; every panel setting reaches every page, including the readable font (2026-12-15).
- Pre-launch checker for demo leftovers and forbidden ad wording.
- v2 header, menu, footer and corner buttons (T55, 2026-12-14): a pinned white pill header with the logo, three links (home, about, treatment areas) and the filled booking button, no phone number. The current page's link is marked; on the appointment page no link is and the booking button takes a sky ring. On phones the pill holds the logo, the booking button and a menu button; the menu is a panel under the bar with the three links, call and WhatsApp, over a dimmed page (Escape, a click on the dimmed page, or a link closes it). The footer is on every page: brand, site links, clinic contact, accessibility note, medical disclaimer, rights. The corner buttons do not move or animate.
- v2 motion (T57, 2026-12-14): follows the Duet motion sheet and only plays when the visitor allows motion (not under the browser's reduced-motion setting, not with the accessibility panel's "stop animations", not without JavaScript); then the page shows its still state. Page load: the hero's photo and copy come in with the section entrance below, then the peach marker wipes in. Every button shrinks to 0.98 on hover (200ms, ease), on pointer devices and only when motion is allowed. The header bar keeps its height on scroll (the sheet's shrink was removed on 2026-12-14); on desktop it is 40px wider on each side than the page panel, at least 16px from the screen edges. With scroll: the about statement's words go from 30% to full colour; the visit path's dots fill, a marker travels along it and each step turns done as the marker passes (all four at the end) while the marker uncovers each photo from top to bottom, the photo's edge level with it; the closing panel's dots and disc loop slowly like the hero's. Section entrance (2026-12-15, Amit): in every section, inner page and the footer, the background fades in and rises 24px, then each element does the same one after another from top to bottom (800ms each, 150ms apart), once, when it is reached. The credentials timeline is complete from the start and enters as one element; today's dot blinks slowly while its ring pulses, there and on the About page. On hover a treatment card shrinks to 0.98 like the buttons and a line draws under its "read more" label from right to left, and so does the "all treatment areas" link; its rings and icon stay still (Amit, 2026-12-14). The FAQ answer eases open and closed in 300ms, while the plus turns into a minus. Every answer starts closed and only one is open at a time. The hero figure (T65, 2026-12-14) has slow ambient loops: the coral dot and the teal circle travel slow full turns along their rings (60s and 80s, opposite ways) and pass behind the photo as the rings do, the peach disc drifts on a 24px circle; they pause while the hero is off screen and never run under reduced motion or "stop animations" (the panel is the pause control WCAG 2.2.2 asks for). Nothing else loops past 5 seconds.
- Inner pages (T58, T59, 2026-12-14): About, Treatment areas and every surgery and guide page share one layout: head (doctor photo on About and topic pages, each surgery page with its own operating-room photo; a generated image on desktop only on Treatment areas; the circles around the photo turn slowly as in the home hero), rows of a heading and content, and a closing panel with the three ways to book. Guide pages close with their own question. Every FAQ, here and on the home page, starts closed and opens one answer at a time.
- Accessibility and privacy pages (T61, 2026-12-14): both use the inner layout with a generated-image head on desktop (none on phones) and no closing panel. The statement keeps every required part (level, adjustments, tested assistive technology, gaps, physical access as yes/no cards, contact card, update date) and a button that opens the accessibility menu; the privacy page ends with the clinic e-mail and the update date.
- Appointment page (T60, 2026-12-14): the inner layout with a generated-image head (desktop only), call, WhatsApp and e-mail buttons in the head, then three rows: the request form (or, when the clinic sets a booking system, a link to it), the address with Waze and Google Maps buttons, and the questions. The preferred time is four pills (any time, morning, afternoon, evening) in place of a list; field borders are #7A84A6 and errors red #B42318. Form states: a focused field has a 2px navy border and a sky ring; after a send with errors a summary appears on top, each bad field gets a red border and its own message with an icon, and focus goes to the first; while sending the button is grey and reads "שולח…"; on success a message takes the button's place; on failure a message appears and the button stays. The form collects name, phone, a time of day, a subject from the clinic's own list and consent, and never health data. Opening hours are not drawn there.
- v2 design (M6, from 2026-12-14): built to the v2 Duet file and tested against it. `/kit/` shows the graphic language (arch, disc, orbit, markers); it is not linked and not indexed. Treatment-area cards link to the area's surgery or guide page when it has one.

## Excluded
- CMS or admin screen.
- Built-in booking calendar; v1 links to an external system or sends a request.
- Blog or articles.

## Later
- CMS (e.g. Decap or TinaCMS on the same files).
- Service detail pages and a blog for SEO.
- Pre-op / "for parents" resource page (seen on royhod.com, drgrubermaayan.co.il).
- More languages (Arabic, Russian).

## Acceptance criteria
1. Every page has correct `lang` and `dir`.
2. axe-core reports 0 WCAG 2.0–2.2 A/AA violations on all pages. **Met for v2** (every page at 1440, 1024 and 390; at 1440 and 390 also with high contrast and with every panel setting on; `tests/a11y.spec.ts`, `tests/keyboard.spec.ts`, 2026-12-14).
3. Text resized to 200% and width 320px show no horizontal scroll. **Met for v2** (every page except the unlinked `/kit/` sheet, `tests/keyboard.spec.ts`, 2026-12-14). Every Tab stop shows a visible focus indicator and is not hidden under the header or a corner button.
4. The accessibility statement includes level, adjustments, tested assistive tech, gaps, physical access, contact and update date.
5. The form shows text errors tied to each field and a summary, and collects no health data.
6. `npm run check:launch` fails while demo values remain.
7. Empty states: no WhatsApp number hides WhatsApp; no booking URL shows the form; no form endpoint opens an email draft. The clinic's site has one: the request is emailed to the clinic (`worker/index.ts`), nothing is stored on the site, and a failure says to call or try again.

## Budget and success test
Budget: default 4 weeks (none stated). Success: one real clinic site launched from the template and a screen-reader review passed.

## Open
- OPEN: Who edits content after launch: the doctor (needs a CMS) or you/an agent (files are enough)?
- OPEN: Business model: sell the template, or build sites as a service?
- OPEN: Default form backend and booking system to integrate (e.g. Doctoronline, Calendly)?
