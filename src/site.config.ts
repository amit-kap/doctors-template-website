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

  /** Search engine ownership tags: the code from Search Console / Bing Webmaster ("HTML tag" method). '' = no tag (a DNS TXT record also works). */
  verification: { google: '', bing: '' },

  /** true = Cloudflare Web Analytics counts visits (no cookies). Cloudflare adds its script to the live site by itself, so no code
   *  here loads it; this only makes the privacy page say so. Keep it the same as the dashboard (README, Search and analytics). */
  analytics: { cloudflare: true },

  /**
   * Last real change to each page's text (YYYY-MM-DD): the sitemap's <lastmod> and the pages' dateModified.
   * CHANGE A DATE WHEN THE PAGE'S TEXT CHANGES. Topic pages carry their own `updated` in he-topics.ts; accessibility uses
   * accessibility.statementUpdated.
   */
  pageUpdated: {
    home: '2026-12-14',
    about: '2026-12-16',
    services: '2026-12-14',
    appointment: '2026-12-14',
    privacy: '2026-12-20',
  } as Record<'home' | 'about' | 'services' | 'appointment' | 'privacy', string>,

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
    /** Where the request form posts. '/api/appointment' = worker/index.ts, which emails `email` above (the same address is
     *  in wrangler.jsonc). Or a Formspree / Web3Forms address. '' = opens an email draft. */
    formEndpoint: '/api/appointment',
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
    statementUpdated: '2026-12-16',
    /** Physical clinic accessibility – shown in the statement and contact page. */
    physical: {
      stepFreeEntrance: true, // confirmed by Ory, 2026-12-16
      elevator: true,
      accessibleParking: true,
      accessibleRestroom: true,
      hearingLoop: true, // a Sonova hearing-assist system
      serviceAnimalsWelcome: true,
    },
  },

  /**
   * Photos: file names in src/assets/photos/ (full-size originals; src/photos.ts makes the web sizes).
   * Alt texts live in src/content/he.ts → images.
   */
  images: {
    /** Swapped 2026-12-10 for the light-shirt photo Amit sent (420px; Ory sent the same size again on 2026-12-16). */
    'portrait-home': 'portrait-home.png',
    'conference-2021': 'conference-2021.jpg',
    'conference-lecture': 'conference-lecture.jpg',
    'microtia-lecture': 'microtia-lecture.jpg',
    /** Operating-room photos of Ory, edited with AI (Ory, 2026-12-16). Surgery pages pick theirs with `image` in he-topics.ts. */
    'ai-or-portrait-1': 'operating-room-closeup.png',
    'ai-or-portrait-2': 'operating-room.png',
    'ai-or-microscope-3': 'operating-room-microscope.png',
    'ai-or-microscope-4': 'operating-room-microscope-tools.png',
    'ai-or-headlight-5': 'operating-room-headlight.png',
    /** v2 AI images (Nano Banana 3), approved by Amit on 2026-12-16. */
    'v2-home-hero': 'home-hero.png',
    'v2-visit-1': 'visit-step-1-call.jpg',
    'v2-visit-2': 'visit-step-2-arrive.jpg',
    'v2-visit-3': 'visit-step-3-exam.jpg',
    'v2-visit-4': 'visit-step-4-followup.jpg',
    'v2-head-services': 'head-treatment-areas.jpg',
    'v2-head-appointment': 'head-appointment.jpg',
    'v2-head-accessibility': 'head-accessibility.jpg',
    'v2-head-privacy': 'head-privacy.jpg',
  } as Record<string, string>,
};

export type Site = typeof site;
