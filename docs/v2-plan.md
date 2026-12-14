# v2 build plan

Draft, 2026-12-14. Source: the v2 Duet file (`Dr Ory Madgar – Home.duet`, page `v2`) and the v2 notes from the design session. Nothing here is in the backlog yet.

## 0. Before any code

1. **Your answers** on the open list in section 1. Build the agreed parts meanwhile; parts that hang on an open answer wait.
2. **Log the work.** On your yes, add milestone `M6 v2 design` with the items in section 2 (T53 to T63) at the head of the queue and park M3 with its items. Done 2026-12-14.
3. **Licence check** on the animal icons before `ref/animal-icons/` or any copy of it is committed. The repo is public.
4. Commit, push and deploy only when you ask.

## 1. Waiting for your yes or no (one batch)

| # | Open point | My default if you agree |
| --- | --- | --- |
| 1 | Font: Duet uses **Rubik 400/700**, the site loads **Heebo** | Switch to Rubik (variable, self-hosted) |
| 2 | New copy: about button "הגישה הטיפולית וההכשרה", footer "© 2026" + doctor's name, street and city joined by a comma | Use as drawn |
| 3 | Parent-guides section on the home page (new) | Add it, update `docs/prd.md` |
| 4 | Appointment: preferred time as **four pills**, field border `#7A84A6`, error red `#B42318`, sky ring on the header button | Use as drawn, update `docs/prd.md` |
| 5 | Graphic kit: arch, disc, orbit, markers; **one ring for a doctor photo, two for a generated image** | Use the kit everywhere, also where Duet still has older shapes |
| 6 | Animal per treatment area (koala, lion, elephant, rabbit, mouse, frog, giraffe, seal, panda, chick) | Use as drawn |
| 7 | Nine AI photos are placeholders | Ship them as placeholders, list them for replacement |
| 8 | Mobile cuts: "לפרטים נוספים" on cards and guides, caption under the portrait | Cut as drawn |
| 9 | Not drawn: tablet, LTR/English, mobile heads with a generated image | Tablet follows mobile below 1024; no head image on phones; English waits (no `en.ts` today) |
| 10 | `AGENTS.md` names `src/content/en.ts`, which does not exist | Fix the rule to say Hebrew now, English later; CSS stays logical so LTR works |

The hero loop stays out until you raise it.

## 2. Milestone M6 v2 design

Goal: the site looks and moves like the v2 Duet design, on every page at 1440 and 390, with 0 axe violations.

Built in this order. Each item reads its values from Duet (`get_jsx` on the artboard), never from a screenshot.

- **T53** `chore` **v2 tokens and type**

  Replace the v1 sage theme with the v2 colours, Rubik, radii, the 120px side margin and the 1248 panel width, as CSS custom properties in `src/styles/`. Old v1 tokens that nothing uses go.

  Done when: `npm run check && npm run build` passes and every colour pair in use passes AA contrast.

- **T54** `feat` **Graphic kit components**

  One `Arch`, `Disc`, `Orbit` and `Markers` set and the four compositions (generated scene, doctor photo, tinted card, tinted panel), with the numbers from the graphic-language sheet `n6lg`. Logical properties only, decorative parts `aria-hidden`.

  Done when: a test page shows all four compositions matching `graphic-language-v2.jpg`, in RTL and LTR.

- **T55** `ux` **Header, menu, footer and corner buttons**

  Header pill with logo, three links and the navy booking button; mobile bar with menu; footer whose last row keeps room for the corner buttons at every width. Accessibility button bottom right, call and WhatsApp bottom left, no drift.

  Done when: at 1440, 1024 and 390 the buttons rest in their footer spots at page end and cover no control mid-page.

- **T56** `ux` **Home page v2**

  Rebuild `JourneyHome.astro` in the drawn order: hero, about panel, treatments (four cards plus "עוד במרפאה"), visit path, credentials, parent guides, FAQ, location with the live map, closing panel. Split it into section components.

  Done when: the page matches `home-v2-desktop-1440.jpg` and `home-v2-mobile-390.jpg`, every text comes from `he.ts`.

- **T57** `feat` **Motion for the v2 pages**

  Hero load (lines rise, photo fades, peach highlight wipes), scroll-driven visit path (CSS scroll timeline, static fallback), card rings on hover. Nothing moves under `prefers-reduced-motion`.

  Done when: the motion sheet `n2dw` plays in Chrome and Safari, and reduced motion shows the final state.

- **T58** `ux` **Inner page layout**

  One layout: page head with a doctor or a generated-image variant, rows of heading and content, the closing panel. Block types: text, list card, term cards, timeline, chips, link list.

  Done when: the six drawn inner pages and the ten others from the page map use it, with no page-specific layout code.

- **T59** `ux` **About, Treatment areas and topic pages**

  Fill the layout for About, Treatment areas (ten cards with animal icons, link lists) and all topic pages from `he-topics.ts`.

  Done when: they match their desktop and mobile exports.

- **T60** `feat` **Appointment page v2**

  Three rows, contact buttons in the head, the preferred-time pills and the form states from sheet `n3w4`. No health data. Corner buttons do not cover form fields on phones.

  Done when: every form state matches `appointment-v2-form-states.jpg` and the form still sends.

- **T61** `ux` **Accessibility and privacy pages**

  Both on the inner layout with a generated-image head, no closing panel.

  Done when: they match their exports.

- **T62** `chore` **v2 images and icons**

  The nine AI placeholders as WebP in `public/images/`, the ten animal icons inline from `currentColor`, Lucide for the rest. Only after the licence check.

  Done when: no page loads an image over 200 KB and every icon is from the approved sets.

- **T63** `chore` **v2 accessibility pass and review**

  axe on every page at 1440, 1024 and 390, high contrast and all panel settings; keyboard and focus states; `docs/prd.md` and `docs/decisions.md` updated.

  Done when: axe reports 0 A/AA violations on all pages and Amit approves each page against Duet.

## 3. How it runs

- Opus supervises; each item goes to a Sonnet agent with the Duet artboard ids and the export to match. Opus checks every result against Duet and the exports before you see it.
- After each item: `npm run check && npm run build`, a screenshot next to the Duet export, then report. No commit until you ask.
- T53 and T54 first, since every page needs them. T55 to T61 can then run two at a time where they touch different files.
