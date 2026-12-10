# Doctors template website: decisions
Technical choices the prd does not settle. Numbered, never renumbered; a changed choice gets a new entry that names the one it replaces. Agents search this file for a number; they never read it whole.

1. 2026-11-24 A taste-skill redesign was tried and reverted, because Amit asked for the reviewed design to stay (plan milestone 2).
2. 2026-11-24 Starter photos are hotlinked from Unsplash as placeholders, because they are free; a real clinic replaces them with local files, and `check:launch` warns while they remain.
3. 2026-11-25 Book buttons link to the clinic's own booking system in a new window rather than embedding it, because the accessibility of embeds is unverified.
4. 2026-11-26 The Clinic layout was merged into Landing (fc8cf42).
5. 2026-12-10 Journey is the only layout; Landing, Profile, Family and the showcase switcher were removed, because Amit chose Journey for M2 (T3). `<html data-template="journey">` stays as the styling hook so the Journey CSS keeps its specificity.
6. 2026-12-10 The version and build go only in `<meta name="generator">`, computed in `astro.config.mjs` and passed in with Vite `define`, so `src/` needs no Node type definitions.
