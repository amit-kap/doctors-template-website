# Doctors template website

The develop process is in `../AGENTS.md`. Read it first.

Verify: `npm run check && npm run build && npm test`

## Rules
1. Every page keeps 0 axe-core WCAG A/AA violations, in every layout and both languages (`docs/prd.md`, acceptance criterion 2).
2. Every text lives in `src/content/he.ts` and `src/content/en.ts`, and clinic data in `src/site.config.ts`. Nothing is hard-coded in templates.
3. CSS uses logical properties, so RTL and LTR both work.
4. The form never collects health data.
5. A behaviour change updates `docs/prd.md` in the same change. A technical choice goes in `docs/decisions.md`.
6. v2 is built to the Duet design and tested against it: read `docs/v2-build.md` before changing a page.
7. Run `npm run check:launch` before any real clinic goes live. It fails while demo values remain.
