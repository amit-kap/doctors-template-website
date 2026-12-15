/**
 * THE ONE FILE TO EDIT PER CLINIC.
 *
 * - Non-language data (phones, accessibility contact, images) lives here.
 * - Texts live in src/content/<lang>.ts (one file per language, same shape).
 * - Everything marked PLACEHOLDER must be replaced before going live.
 */

export type Lang = 'he';

export const site = {
  /** The site is Hebrew only. A second language would be served under a prefix, e.g. /en/. */
  languages: ['he'] as Lang[],

  /** Public URL, used for canonical links. */
  url: 'https://orymadgar.co.il',

  /** Optional brand override. Leave empty to use the default palette. */
  brand: {
    // primary: 'oklch(45% 0.09 200)',
  } as { primary?: string },

  doctor: {
    /** Keys in images below. */
    portrait: 'portrait-home',
    aboutPortrait: 'ai-or-portrait-2', // AI operating-room photo (Amit, 2026-12-13)
  },

  contact: {
    phone: '055-2636320',
    phoneHref: '+972552636320',
    whatsapp: '972552636320', // digits only, or '' to hide
    email: 'drorymadgar@gmail.com',
    /** External booking system (Doctoronline, Calendly, Zimmer…). '' = use the built-in request form. */
    bookingUrl: '',
    /** Name of that booking system, for documentation only (not shown yet): 'Medform', 'Klinix', 'Tipulog'. */
    bookingProvider: '',
    /** Where the request form posts. Formspree / Web3Forms / own endpoint. '' = opens an email draft. */
    formEndpoint: '',
    mapsQuery: 'מרכז רפואי רמת אביב, איינשטיין 40, תל אביב', // used for Google Maps / Waze links and the map
    /** Google Static Maps API key (public by design: restrict it to the site's domain in Google Cloud).
     *  Set: the home page shows a static map with no controls. '' = the live Google Maps embed instead. */
    mapsStaticKey: '',
    mapZoom: 17,
  },

  accessibility: {
    /** Required by regulation 35: name and contact of the accessibility coordinator. */
    coordinatorPhone: '055-2636320', // Ory is the coordinator (his email, 2026-12-11)
    coordinatorEmail: 'drorymadgar@gmail.com',
    /** Date the accessibility statement was last reviewed (YYYY-MM-DD). */
    statementUpdated: '2026-12-12',
    /** Physical clinic accessibility – shown in the statement and contact page. */
    physical: {
      stepFreeEntrance: true, // not confirmed by Ory yet
      elevator: true,
      accessibleParking: true,
      accessibleRestroom: true,
      hearingLoop: true, // a Sonova hearing-assist system
      serviceAnimalsWelcome: true,
    },
  },

  /**
   * Ory's photos, placed as in ref/assets/preview.jpg and readme-he.txt; originals are in ref/assets/.
   * Alt texts live in src/content/he.ts → images.
   */
  images: {
    /** Swapped 2026-12-10 for the light-shirt photo Amit sent (420px only; ask Ory for the full-size file). */
    'portrait-home': { src: '/images/01b-home-portrait-light.webp', width: 420, height: 482 },
    'conference-2021': { src: '/images/06-international-conference-2021.webp', width: 750, height: 960 },
    'conference-lecture': { src: '/images/07-conference-lecture.webp', width: 830, height: 1137 },
    'microtia-lecture': { src: '/images/08-microtia-lecture-2019.webp', width: 1250, height: 980 },
    /** AI-made operating-room image from Ory (a "ChatGPT Image" file). */
    'ai-or-portrait-2': { src: '/images/ai-or-portrait-2.webp', width: 1000, height: 1249 },
    /** v2 AI placeholders (Nano Banana 3, prompts in the Duet file's exports/ai-placeholders/prompts.md). Replace or approve before launch. */
    'v2-home-hero': { src: '/images/v2-home-hero-2.webp', width: 895, height: 1120 },
    'v2-visit-1': { src: '/images/v2-visit-step-1-call.webp', width: 895, height: 1120 },
    'v2-visit-2': { src: '/images/v2-visit-step-2-arrive.webp', width: 895, height: 1120 },
    'v2-visit-3': { src: '/images/v2-visit-step-3-exam.webp', width: 895, height: 1120 },
    'v2-visit-4': { src: '/images/v2-visit-step-4-followup.webp', width: 895, height: 1120 },
    'v2-head-services': { src: '/images/v2-head-treatment-areas.webp', width: 895, height: 1120 },
    'v2-head-appointment': { src: '/images/v2-head-appointment.webp', width: 895, height: 1120 },
    'v2-head-accessibility': { src: '/images/v2-head-accessibility.webp', width: 895, height: 1120 },
    'v2-head-privacy': { src: '/images/v2-head-privacy.webp', width: 895, height: 1120 },
  } as Record<string, { src: string; width?: number; height?: number }>,
};

export type Site = typeof site;
