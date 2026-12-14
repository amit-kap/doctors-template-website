## Inbox

---

## Open items

### M6 v2 design
Goal: The site looks and moves like the v2 Duet design on every page at 1440 and 390, with 0 axe violations. Spec: docs/v2-plan.md

- **T53** `chore` **v2 tokens and type**

  Replace the v1 sage theme with the v2 colours, type, radii, side margins and panel width as CSS custom properties in `src/styles/`. Values come from the v2 Duet page.

  Done when: `npm run check && npm run build` passes and every colour pair in use passes AA contrast.

- **T54** `feat` **Graphic kit components**

  One set of arch, disc, orbit and markers, and the four compositions from the graphic-language sheet, written with logical properties. Every page uses this one kit.

  Done when: a test page shows all four compositions matching `graphic-language-v2.jpg`, in RTL and LTR.

- **T55** `ux` **Header, menu, footer and corner buttons**

  The v2 header with the navy booking button, the mobile menu, and a footer whose last row keeps room for the fixed corner buttons. Nothing drifts.

  Done when: at 1440, 1024 and 390 the corner buttons rest in their footer spots at page end and cover no control mid-page.

- **T56** `ux` **Home page v2**

  Rebuild the home page in the drawn section order, split into section components, with every text from `he.ts`.

  Done when: the page matches `home-v2-desktop-1440.jpg` and `home-v2-mobile-390.jpg`.

- **T57** `feat` **Motion for the v2 pages**

  Hero load motion, the scroll-driven visit path and card hover rings, from the motion sheet. Nothing moves under reduced motion.

  Done when: the motion plays in Chrome and Safari, and reduced motion shows the final state.

- **T58** `ux` **Inner page layout**

  One inner layout: a page head with a doctor or a generated-image variant, rows of heading and content blocks, and the closing panel.

  Done when: all 16 inner pages from the page map use it with no page-specific layout code.

- **T59** `ux` **About, Treatment areas and topic pages**

  Fill the inner layout for About, Treatment areas with the animal-icon cards, and every topic page.

  Done when: they match their desktop and mobile exports.

- **T60** `feat` **Appointment page v2**

  The v2 appointment page with contact buttons in the head, preferred-time pills and the drawn form states. The form still collects no health data.

  Done when: every form state matches `appointment-v2-form-states.jpg`, the form sends, and no corner button covers a field on a phone.

- **T61** `ux` **Accessibility and privacy pages**

  Both pages on the inner layout with a generated-image head and no closing panel.

  Done when: they match their desktop and mobile exports.

- **T62** `chore` **v2 images and icons**

  The nine AI placeholder photos as WebP and the ten animal icons inline, after Amit checks the icon licence. Lucide for every other icon.

  Done when: no page loads an image over 200 KB and every icon comes from an approved set.

- **T63** `chore` **v2 accessibility pass and review**

  axe, keyboard and focus on every page, and `docs/prd.md` and `docs/decisions.md` updated for v2.

  Done when: axe reports 0 A/AA violations on all pages at 1440, 1024 and 390, and Amit approves each page against Duet.

---

## Needs input

---

## Parked

### M3 Finished and customized
Goal: The Journey design is finished for Ory Madgar's clinic and the site goes live.

- **T23** `chore` **Review the remaining template texts with Ory**

  The visit steps, the home FAQ, the clinic access details and some home section texts are still the template's generic copy, not Ory's.

  Done when: Ory confirms or replaces each of them.

- **T25** `chore` **Get full-size photos 04 and 05**

  Photos 04 (surgical team) and 05 (operating room) were not in Ory's zip. They are cut from `preview.jpg` at 318×211, so they look soft on large screens.

  Done when: the full-size files replace the crops in `public/images/`.

- **T22** `chore` **Clinic email and accessibility contact**

  `check:launch` still fails on the demo clinic email, the accessibility contact email and the site address. The contact phone is set to the clinic phone for now.

  Done when: `check:launch` reports no demo values.

  Question: Which email should the clinic and the accessibility contact use, and is Ory the accessibility contact?

- **T8** `ux` **Finish the Journey design**

  Polish the Journey pages (home, about, services, appointment, accessibility, privacy) so the design is final.

  Done when: Amit approves every page at 375px and 1280px, and axe still reports 0 violations.

  Question: What in the current design is not finished yet?

- **T5** `chore` **Deploy the finished site**

  Put the finished site live.

  Done when: the site opens on its own address.

  Question: On which address does it go live?

### M4 Simple CMS
Goal: The clinic edits its own texts and photos in a very simple editor, without touching files.

- **T6** `feat` **Add a very simple CMS**

  (was M5) A very user-friendly way for the clinic to edit the site's content. Scope and timing are still open.

  Done when: a text change made in the CMS shows on the live site.

  Question: Status TBD. Which approach, and when does it start?

---
