# Backlog

## Inbox

## Open items
- **T9** `chore` Shorten the hero heading
  (from Ory, 2026-12-08) Keep "אף אוזן גרון" and remove "לילדים ולמבוגרים". Also remove the line "מרפאה פרטית לאף אוזן גרון – תל אביב-יפו".
  Done when: the home hero shows only "אף אוזן גרון" in Hebrew, and the English hero matches.
- **T10** `chore` Update the clinic address
  (from Ory) מרכז רפואי רמת אביב, ברודצקי 40, מגדל קניון רמת אביב, קומה 3. Also the map and Waze query.
  Done when: every page and the map and Waze links show the new address, in both languages.
- **T11** `chore` Update the phone number
  (from Ory) 055-2636320, in `site.config.ts` (`phone` and `phoneHref`).
  Done when: every call link dials +972552636320.
  Question: Should WhatsApp use the same number?
- **T12** `chore` Remove opening hours and reimbursement and insurance
  (from Ory) Remove the hours table, the "open now" status and the reimbursement and insurance section from every page.
  Done when: no page shows hours, an open-now status or insurance, and axe still reports 0 violations.
- **T13** `chore` Remove the license numbers
  (from Ory) Remove the license and specialist license numbers and the register link. `docs/guide.md` says they are shown, so it changes too.
  Done when: no page shows a license number, and `check:launch` no longer asks for one.
- **T14** `feat` About page and doctor details from Ory's CV
  (from Ory) Replace the demo doctor with ד״ר אורי מדג׳ר: title, bio, "האני מאמין", academic work, education and memberships from `ref/assets/clinic_about_cv_RTL.docx`. The Hebrew changes to the masculine forms throughout, and the focus is paediatric ENT.
  Done when: the about page and the doctor details on every page come from the CV, with no feminine forms left.
  Question: How is the name spelled in English: Ory or Ori Madgar?
- **T15** `chore` Areas of care from the CV
  (from Ory) The services list becomes the ten areas in the CV's "תחומי התמחות וטיפול".
  Done when: the services page and the home treatments show those ten areas.
- **T16** `feat` Add the surgery pages
  (from Ory) Seven pages from `ref/assets/clinic_surgery_pages_RTL.docx`: tonsils, adenoids, ear tubes, tympanoplasty, tongue-tie, thyroglossal cyst and branchial cyst. Each has sections and its own FAQ. This is a new page type, and the prd lists it under Later.
  Done when: each surgery has its own page in both languages, linked from the services page, with 0 axe violations.
- **T17** `feat` Parent FAQ pages
  (from Ory) Four topic pages from `ref/assets/clinic_faq_pages_RTL.docx`: snoring, mouth breathing, fluid in the ears and recurrent ear infections. Each ends with the fixed "מתלבטים האם ילדכם זקוק לטיפול?" block and a book link.
  Done when: the four pages exist in both languages, linked from the site, with 0 axe violations.
- **T18** `chore` Use Ory's own photos
  (from Ory) Use the WebP photos in `ref/assets/` (home portrait, about portrait, microscope surgery and three conference photos) with the alt texts in `readme-he.txt`, and remove the Unsplash placeholders.
  Done when: no Unsplash photo is left and `check:launch` passes the photo check.
  Question: The five "ChatGPT Image" PNGs look AI-made, and the readme says the zip photos are not. Are the PNGs meant for the site too?
- **T19** `ux` Ory's logo in the header
  (from Ory) `ref/assets/logo.png`, which Ory made with AI. It needs a clean, transparent version that is sharp at header size, with the doctor's name as its text alternative.
  Done when: the header shows the logo in both languages and in high-contrast mode, with 0 axe violations.
- **T20** `chore` Fixed medical disclaimer
  (from Ory) Use the fixed footer text from the docx ("המידע באתר נועד להעניק להורים ידע כללי…") in place of the current disclaimer.
  Done when: every page's footer shows Ory's text.
- **T21** `chore` English versions of Ory's texts
  Ory's texts are Hebrew only. Every new Hebrew text needs an English version in `en.ts`.
  Done when: the English site has no Hebrew text and no leftover demo text.
  Question: Should I translate, or will Ory send the English?

### M2 Finished and customized
Goal: The Journey design is finished for Ory Madgar's clinic and the site goes live.
- **T8** `ux` Finish the Journey design
  Polish the Journey pages (home, about, services, appointment, accessibility, privacy) so the design is final, in Hebrew and in English.
  Done when: Amit approves every page at 375px and 1280px in both languages, and axe still reports 0 violations.
  Question: What in the current design is not finished yet?
- **T5** `chore` Deploy the finished site
  Put the finished site live.
  Done when: the site opens on its own address in both languages.
  Question: On which address does it go live?

### M3 Simple CMS
Goal: The clinic edits its own texts and photos in a very simple editor, without touching files.
- **T6** `feat` Add a very simple CMS
  (was M5) A very user-friendly way for the clinic to edit the site's content. Scope and timing are still open.
  Done when: a text change made in the CMS shows on the live site in both languages.
  Question: Status TBD. Which approach, and when does it start?

## Parked
