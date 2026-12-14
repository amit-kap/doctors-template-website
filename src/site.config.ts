/**
 * THE ONE FILE TO EDIT PER CLINIC.
 *
 * - Non-language data (phones, license numbers, images) lives here.
 * - Texts live in src/content/<lang>.ts (one file per language, same shape).
 * - Everything marked PLACEHOLDER must be replaced before going live.
 */

export type Lang = 'he';

export const site = {
  /** The site is Hebrew only. A second language would be served under a prefix, e.g. /en/. */
  languages: ['he'] as Lang[],

  /** Public URL, used for canonical links. */
  url: 'https://example-clinic.co.il', // PLACEHOLDER

  /** Optional brand override. Leave empty to use the default palette. */
  brand: {
    // primary: 'oklch(45% 0.09 200)',
  } as { primary?: string; accent?: string },

  doctor: {
    /** Header icon in /public/images/, shown beside the name (the icon from Ory's logo, without its text).
     *  '' shows the name alone. The full logo with text is logo.webp. */
    logo: '/images/logo-icon.webp',
    /** License numbers, shown with a link to the Ministry of Health register. '' hides them (Ory asked to hide both). */
    licenseNumber: '',
    specialistLicenseNumber: '',
    /** Keys in images below. */
    portrait: 'portrait-home',
    aboutPortrait: 'ai-or-portrait-2', // AI operating-room photo (Amit, 2026-12-13); the suit photo is portrait-about
    /** Photo beside the home credentials list. '' hides it. */
    credPhoto: 'ai-or-headlight-5',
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

  /** Opening hours, 0 = Sunday … 6 = Saturday, 24h strings, e.g. { day: 0, open: '08:00', close: '16:00' }. [] hides hours everywhere (Ory asked to hide them). */
  hours: [] as { day: number; open: string; close: string }[],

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

  social: {
    facebook: '',
    instagram: '',
    linkedin: '',
  },

  /** Photo behind the home hero (a key in images below). '' shows the site's sage with the logo icon as a faint mark. */
  heroImage: 'hero-playroom',
  /**
   * Ory's photos, placed as in ref/assets/preview.jpg and readme-he.txt; originals are in ref/assets/.
   * Alt texts live in src/content/he.ts → images.
   */
  images: {
    /** Swapped 2026-12-10 for the light-shirt photo Amit sent (420px only; ask Ory for the full-size file). The blue-background one is 01-home-portrait.webp. */
    'portrait-home': { src: '/images/01b-home-portrait-light.webp', width: 420, height: 482 },
    'portrait-about': { src: '/images/02-about-portrait.webp', width: 1280, height: 1600 },
    'microscope-surgery': { src: '/images/03-microscope-surgery.webp', width: 864, height: 1080 },
    'conference-2021': { src: '/images/06-international-conference-2021.webp', width: 750, height: 960 },
    'conference-lecture': { src: '/images/07-conference-lecture.webp', width: 830, height: 1137 },
    'microtia-lecture': { src: '/images/08-microtia-lecture-2019.webp', width: 1250, height: 980 },
    /** Unsplash License (free, no credit required): https://unsplash.com/photos/eVm3qlRnf_Y */
    'hero-playroom': { src: '/images/hero-playroom.webp', width: 2400, height: 1600, credit: 'Roman Kravtsov / Unsplash' },
    /** Pexels License (free, no credit required): https://www.pexels.com/photo/7282613/ */
    'step-call-mom': { src: '/images/step-call-mom.webp', width: 999, height: 1500, credit: 'Sarah Chai / Pexels' },
    /** Pexels License: https://www.pexels.com/photo/32458407/ */
    'step-drive-city': { src: '/images/step-drive-city.webp', width: 1000, height: 1333, credit: 'Ahmet Emre Usta / Pexels' },
    /** Pexels License: https://www.pexels.com/photo/7447006/ */
    'step-exam': { src: '/images/step-exam.webp', width: 1000, height: 1500, credit: 'Gustavo Fring / Pexels' },
    /** Pexels License: https://www.pexels.com/photo/6210292/ */
    'step-followup': { src: '/images/step-followup.webp', width: 1000, height: 1500, credit: 'Yan Krukau / Pexels' },
    /** AI-made operating-room images from Ory (the "ChatGPT Image" files). */
    'ai-or-portrait-1': { src: '/images/ai-or-portrait-1.webp', width: 1000, height: 1249 },
    'ai-or-portrait-2': { src: '/images/ai-or-portrait-2.webp', width: 1000, height: 1249 },
    'ai-or-microscope-3': { src: '/images/ai-or-microscope-3.webp', width: 1000, height: 1249 },
    'ai-or-microscope-4': { src: '/images/ai-or-microscope-4.webp', width: 1000, height: 1249 },
    'ai-or-headlight-5': { src: '/images/ai-or-headlight-5.webp', width: 1000, height: 1249 },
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
  } as Record<string, { src: string; width?: number; height?: number; credit?: string; page?: string }>,
};

export type Site = typeof site;
