## Inbox

---

## Open items

- **T66** `chore` **Remove Glaze from the v2 pages (end-of-project cleanup)**

  Amit, 2026-12-14: do this in the cleanup at the end, not now. Glaze still reaches v2 pages in four places: `Base.astro` loads `styles/glaze.css` (Tailwind preflight, utilities and Glaze tokens) on every page; the accessibility panel (`components/A11yPanel.astro`) is built from Glaze `buttonVariants` and Tailwind classes; the 404 page uses `LinkButton` (Glaze, via `lib/button.ts`); `a11y.css` targets Glaze's `[data-slot='button']`. Unused v1 parts (`templates/journey`, `OpenNow`, `License`, `Hours`, `journey-glaze.css`) and the `@amit-kap/glaze` dependency can go with it.

  Done when: no v2 page loads Glaze CSS or classes, a small own reset replaces Tailwind's preflight, the panel and 404 keep their look, every page lays out exactly as before (compare element positions and styles before and after), and `prd.md` no longer says the site is built from Glaze.

- **T65** `feat` **Hero section motion**

  The hero figure's coral dot and teal circle turn along their rings behind the photo, the disc drifts gently, and the photo has a scroll parallax on desktop.

  Done when: the loops run slowly, keep the parts on their rings, pause off screen, stop under reduced motion and "stop animations", and the photo moves at most 20px.

- **T64** `feat` **v2 section reveal**

  Every section on every v2 page rises and fades in once as it enters the screen, with one subtle timing for the whole site.

  Done when: home, inner pages, appointment form and footer reveal heading then body (500ms, 12px, 60ms apart), nothing reveals inside another reveal, and reduced motion or "stop animations" shows everything still.

---

## Needs input

---

## Parked

- **T23** `chore` **Review the remaining template texts with Ory**

  The visit steps, the home FAQ, the clinic access details and some home section texts are still the template's generic copy, not Ory's.

  Done when: Ory confirms or replaces each of them.

- **T22** `chore` **Clinic email and accessibility contact**

  `check:launch` still fails on the demo clinic email, the accessibility contact email and the site address. The contact phone is set to the clinic phone for now.

  Done when: `check:launch` reports no demo values.

  Question: Which email should the clinic and the accessibility contact use, and is Ory the accessibility contact?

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
