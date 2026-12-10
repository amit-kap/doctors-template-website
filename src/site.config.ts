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
    /** Header logo in /public/images/. '' shows the name as text. */
    logo: '/images/logo.webp',
    /** License numbers, shown with a link to the Ministry of Health register. '' hides them (Ory asked to hide both). */
    licenseNumber: '',
    specialistLicenseNumber: '',
    /** Keys in images below. */
    portrait: 'portrait-home',
    aboutPortrait: 'portrait-about',
  },

  contact: {
    phone: '055-2636320',
    phoneHref: '+972552636320',
    whatsapp: '972552636320', // digits only, or '' to hide
    email: 'clinic@example.co.il', // PLACEHOLDER
    /** External booking system (Doctoronline, Calendly, Zimmer…). '' = use the built-in request form. */
    bookingUrl: '',
    /** Name of that booking system, for documentation only (not shown yet): 'Medform', 'Klinix', 'Tipulog'. */
    bookingProvider: '',
    /** Where the request form posts. Formspree / Web3Forms / own endpoint. '' = opens an email draft. */
    formEndpoint: '',
    mapsQuery: 'ברודצקי 40, תל אביב', // used for Google Maps / Waze links
  },

  /** Opening hours, 0 = Sunday … 6 = Saturday, 24h strings, e.g. { day: 0, open: '08:00', close: '16:00' }. [] hides hours everywhere (Ory asked to hide them). */
  hours: [] as { day: number; open: string; close: string }[],

  accessibility: {
    /** Required by regulation 35: name and contact of the accessibility coordinator. */
    coordinatorPhone: '055-2636320', // the clinic phone; confirm with Ory
    coordinatorEmail: 'access@example.co.il', // PLACEHOLDER
    /** Date the accessibility statement was last reviewed (YYYY-MM-DD). */
    statementUpdated: '2026-11-24',
    /** Physical clinic accessibility – shown in the statement and contact page. */
    physical: {
      stepFreeEntrance: true,
      elevator: true,
      accessibleParking: true,
      accessibleRestroom: false,
      hearingLoop: false,
      serviceAnimalsWelcome: true,
    },
  },

  social: {
    facebook: '',
    instagram: '',
    linkedin: '',
  },

  /**
   * Ory's own photos, in /public/images/ (originals and the AI-made operating-room images are in ref/assets/).
   * Alt texts live in src/content/he.ts → images.
   */
  images: {
    'portrait-home': { src: '/images/01-home-portrait.webp', width: 830, height: 945 },
    'portrait-about': { src: '/images/02-about-portrait.webp', width: 1280, height: 1600 },
    'microscope-surgery': { src: '/images/03-microscope-surgery.webp', width: 864, height: 1080 },
    'conference-2021': { src: '/images/06-international-conference-2021.webp', width: 750, height: 960 },
    'conference-lecture': { src: '/images/07-conference-lecture.webp', width: 830, height: 1137 },
    'microtia-lecture': { src: '/images/08-microtia-lecture-2019.webp', width: 1250, height: 980 },
  } as Record<string, { src: string; width?: number; height?: number; credit?: string; page?: string }>,
};

export type Site = typeof site;
