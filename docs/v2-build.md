# Building v2 to the Duet design

How every v2 part is built and proven. The design is the Duet file `Dr Ory Madgar – Home.duet`, page `v2`. Its data is copied into `tests/duet/v2.json`; refresh it with `npm run duet:sync` only when the design changes.

## Read the design

- `node scripts/duet-node.mjs --artboards` lists the artboards, their routes and their sections.
- `node scripts/duet-node.mjs <node id> [depth] [--no-svg]` prints a node and its children: type, layer name, every style, text, image file, Lucide icon name or custom svg.
- The pictures: `/Users/amitka/Documents/Duet/Dr Ory Madgar – Home.duet/exports/`.
- Take every value from the node data, never from a picture.

| Page | Desktop 1440 | Mobile 390 | Route |
| --- | --- | --- | --- |
| Home | n21v | n3e0 (menu open: n3p7) | `/` |
| About | n472 | n473 | `/about/` |
| Treatment areas | n474 | n475 | `/services/` |
| Topic (tonsils) | n2ze | n3p6 | `/surgery/tonsils/` |
| Appointment | n3w2 | n3w3 | `/appointment/` |
| Accessibility | n5zh | n5zj | `/accessibility/` |
| Privacy | n5zi | n5zk | `/privacy/` |

Spec sheets: form states n3w4, graphic language n6lg, motion n2dw.

## Link the site to the design

1. Every element that stands for a Duet node gets `data-duet="<key>"`. Keys are short, kebab-case, dotted by area: `hero`, `hero.label`, `hero.visual.arch`. A repeated element shares one key; the map picks the nth with `key#n` (from 1).
2. One map file per artboard, `tests/duet/map/<artboard id>.json` (format at the top of `tests/duet/map.ts`). Desktop and mobile artboards map to the same keys where the element is the same.
3. Linked: every section (the artboard's direct children) and every node that draws something (text, image, svg, rectangle, frame with a background, border or shadow). Pure layout frames may be linked; then they are checked too.
4. `skip` only with a real reason a reviewer would accept, for example "Duet shows a screenshot of the map; the site has the live embed". `pending` holds the subtrees a later item builds; it is empty when M6 ends.
5. Corner buttons are `position: fixed` and carry `data-duet-fixed`; list their Duet nodes in `hideInVisual`.
6. Live third-party content that Duet draws as a still (the Google map) carries `data-duet-live`; list its Duet node in `hideInVisual` and in `skip`. Never loosen `visual` for it.

## The tests

`npm run build && npx playwright test tests/design.spec.ts -g "home 1440"` runs one artboard. For each linked node it checks:

- width, height, and x and y inside its section, within 3px;
- the computed colours, font size, weight, line height, letter spacing, borders, radii, shadow and opacity;
- the text, word for word;
- each section as a picture, at most 3% of pixels different.

A failure names the Duet node and the value it expects. The fix is in the site, never in the test: do not edit `tests/duet/v2.json`, `render.ts`, `map.ts` or `design.spec.ts`. A `tolerance` or `visual` override in a map needs a reason, and the supervisor's review.

`npm test` also runs axe on every page at 1440, 1024 and 390, the token contrast pairs, and the sideways-scroll check at seven widths.

## Rules for the code

1. Sizes in rem (Duet px ÷ 16), so the text-size control scales the page. 1px lines stay px.
2. Logical properties only. Duet draws RTL: a node's `left` is the inline end, `right` the inline start.
3. Every text from `src/content/he.ts` (or `he-topics.ts`), every clinic value from `src/site.config.ts`. A string the design has and the content lacks is added to `he.ts`.
4. Colours, radii and shadows from `src/styles/v2/tokens.css`.
5. Between the two drawn widths the layout is fluid: desktop from 1024, mobile below it; no sideways scroll at any width.
6. Decorative shapes are `aria-hidden="true"`. Icons are Lucide (the Duet node names it), except the animal faces, which are the custom svgs in the data.
7. Motion only under `prefers-reduced-motion: no-preference` and without the accessibility panel's stop-motion setting; the tests run with reduced motion, so the final state is what they see.
8. v2 parts live in `src/components/v2/` and `src/templates/v2/`; a v1 file is deleted when nothing uses it.
