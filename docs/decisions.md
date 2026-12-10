# Doctors template website: decisions
Technical choices the prd does not settle. Numbered, never renumbered; a changed choice gets a new entry that names the one it replaces. Agents search this file for a number; they never read it whole.

1. 2026-11-24 A taste-skill redesign was tried and reverted, because Amit asked for the reviewed design to stay (plan milestone 2).
2. 2026-11-24 Starter photos are hotlinked from Unsplash as placeholders, because they are free; a real clinic replaces them with local files, and `check:launch` warns while they remain.
3. 2026-11-25 Book buttons link to the clinic's own booking system in a new window rather than embedding it, because the accessibility of embeds is unverified.
4. 2026-11-26 The Clinic layout was merged into Landing (fc8cf42).
5. 2026-12-10 Journey is the only layout; Landing, Profile, Family and the showcase switcher were removed, because Amit chose Journey for M2 (T3). `<html data-template="journey">` stays as the styling hook so the Journey CSS keeps its specificity.
6. 2026-12-10 The version and build go only in `<meta name="generator">`, computed in `astro.config.mjs` and passed in with Vite `define`, so `src/` needs no Node type definitions.
7. 2026-12-10 The site is Hebrew only: `en.ts`, the language switch and hreflang are gone, but `Lang`, `ctx.lang` and `href()` stay so a language can be added back.
8. 2026-12-10 Ory's surgery and guide texts were converted from the Word files by script (`he-topics.ts`), not retyped, so the medical wording is unchanged; a word count matched the source. Topic pages share one template, `journey/Topic.astro`.
9. 2026-12-10 Hours, insurance, license numbers, address notes and the hero label hide when empty, instead of being deleted from the templates, so the template still serves other clinics.
10. 2026-12-10 The five AI-made operating-room images are kept in `ref/assets/` but not used on the site until Amit decides (T24).
11. 2026-12-10 Replaces 10. Photos follow `ref/assets/preview.jpg` and `readme-he.txt`: 01 home, 02 about, 03 ear surgeries, 04 and 05 other surgeries, 06-08 the about page's academic section. The five AI-made images fill the home page's decorative spots, on Amit's word to use all images.
12. 2026-12-10 The site keeps Astro and renders Glaze's React components at build time; a component ships JavaScript only as an island (`client:visible` or `client:idle`). Glaze's `base.css` is imported, not `globals.css`, so Nova's Geist font stays out. Site CSS stays unlayered, so it wins over Glaze's layered styles until T32 removes it. Not chosen: a React single-page app (loses the pre-built HTML).
13. 2026-12-10 React runs only at build time: no page sends React to the browser. Glaze is used for parts that work without JavaScript; the FAQ (`<details>`), phone menu and accessibility panel keep native HTML and small scripts, styled with Glaze tokens. Not chosen: Glaze's Accordion, Dialog, Drawer and Switch as islands (about 60 KB of React per page, and they need JavaScript to work).
