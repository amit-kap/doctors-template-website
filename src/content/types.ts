/** Shape every language file must follow. TypeScript flags any missing text. */

/** A paragraph, a bullet ('li') or a note. `lead` is a bold term that starts the paragraph. */
export type Block = { type: 'p' | 'li' | 'note'; text: string; lead?: string };
/** A surgery or parent-guide page, from Ory's Word files. */
export interface Topic {
  slug: string;
  /** Last change to the page's text (YYYY-MM-DD): the sitemap's <lastmod>. Change it with the text, not for a new photo. */
  updated: string;
  title: string;
  /** Photo in the page head: a key of site.config.ts images. Empty = site.doctor.aboutPortrait. */
  image?: string;
  intro: Block[];
  sections: { h: string; blocks: Block[] }[];
  faq: { q: string; a: Block[] }[];
}
type Item = { year: string; title: string; place: string };

export interface Content {
  meta: { siteName: string; description: string; /** The home page's whole title (no site name added). */ homeTitle: string };
  ui: {
    nav: Record<'home' | 'about' | 'services' | 'appointment' | 'accessibility' | 'privacy', string>;
    skipToContent: string;
    menu: string;
    mainNav: string;
    footerNav: string;
    footerClinic: string;
    book: string;
    call: string;
    callFull: string;
    /** Accessible name of the group of corner buttons (WhatsApp, call). */
    contactGroup: string;
    whatsapp: string;
    whatsappFull: string;
    email: string;
    newWindow: string;
    readMore: string;
    /** Title of the /kit/ page that shows the v2 graphic language (not linked, not indexed). */
    kitTitle: string;
    allServices: string;
    address: string;
    directions: string;
    openWaze: string;
    openMaps: string;
    /** Accessible name of the embedded map (iframe title). */
    mapTitle: string;
    faqTitle: string;
    insuranceTitle: string;
    credentialsTitle: string;
    positionsTitle: string;
    membershipsTitle: string;
    publicationsTitle: string;
    languagesSpoken: string;
    accessibleSite: string;
    accessibleSiteLong: string;
    statementUpdated: string;
    rights: string;
    medicalDisclaimer: string;
    notFoundTitle: string;
    notFoundText: string;
    backHome: string;
    today: string;
    /** Year column of a timeline entry that is still current, e.g. a position held today. */
    timelineNow: string;
  };
  a11y: Record<
    | 'open' | 'title' | 'close' | 'textSize' | 'smaller' | 'larger' | 'contrast' | 'monochrome'
    | 'links' | 'readable' | 'spacing' | 'motion' | 'focus' | 'reset' | 'resetDone' | 'statement' | 'note' | 'on' | 'off',
    string
  >;
  doctor: {
    title: string;
    name: string;
    fullName: string;
    specialty: string;
    /** Short line under the name in the header, as in the clinic logo. */
    brandLine: string;
    intro: string;
    shortBio: string;
    /** Second home paragraph under shortBio, in the same third person. */
    shortBioMore: string;
    bio: string[];
    philosophy: string;
    /** Longer sections on the about page, e.g. "האני מאמין שלי". Empty list hides them. */
    sections: { title: string; paragraphs: string[]; images?: string[] }[];
    education: Item[];
    positions: Item[];
    memberships: string[];
    publications: string[];
    languages: string[];
  };
  serviceGroups: { id: string; title: string }[];
  /** `page`: the surgery or guide page the area links to, as '<kind>/<slug>'. */
  services: { id: string; page?: `${'surgery' | 'guides'}/${string}`; group: string; title: string; summary: string; details: string[] }[];
  visit: { title: string; text: string }[];
  insurance: { text: string; items: string[] };
  faq: { q: string; a: string }[];
  address: {
    street: string;
    city: string;
    /** The postal address for search engines: street and city only. */
    postal: { street: string; locality: string };
    notes: string;
  };
  appointment: {
    title: string;
    intro: string;
    formTitle: string;
    name: string;
    phone: string;
    phoneHint: string;
    preferred: string;
    preferredOptions: string[];
    service: string;
    serviceOther: string;
    consent: string;
    privacyNotice: string;
    required: string;
    submit: string;
    sending: string;
    success: string;
    error: string;
    errorsSummary: string;
    errName: string;
    errPhone: string;
    errConsent: string;
    externalTitle: string;
    externalText: string;
    openingMail: string;
  };
  images: Record<string, string>;
  statement: Statement;
  privacy: { title: string; updated: string; sections: { h: string; p: string[] }[] };
  /** Surgery pages, served at /surgery/<slug>/. */
  surgeries: Topic[];
  /** Parent-guide pages, served at /guides/<slug>/. */
  guides: Topic[];
  /** Closing block at the end of every parent-guide page. */
  guidesClosing: { title: string; text: string; cta: string };
  /** Labels for the surgery / guide pages. */
  topicLabels: Record<'surgeriesTitle' | 'surgeriesIntro' | 'guidesTitle' | 'guidesIntro' | 'backToServices' | 'breadcrumb' | 'surgeryLabel' | 'guideLabel' | 'faqTitle' | 'listAria', string>;
  /** Texts of the home page sections. */
  journey: {
    heroLabel: string;
    /** Words after the hero label, e.g. the area. '' shows the label alone. */
    heroPlace: string;
    /** The hero headline, one entry per line (two short lines). */
    heroLines: string[];
    /** The hero paragraph: about the clinic, not the doctor (the about section covers the doctor). */
    heroIntro: string;
    visitIntro: string;
    credTitle: string;
    bookFirst: string;
    aboutLabel: string;
    treatmentsLabel: string;
    treatmentsTitle: string;
    whyLabel: string;
    whyTitle: string;
    goodToKnow: string;
    pathLabel: string;
    pathTitle: string;
    pathEnd: string;
    /** One short phase name per visit step (same order as `visit`), shown on the stepper. */
    pathPhases: string[];
    doctorLabel: string;
    doctorWords: string;
    faqLabel: string;
    locationLabel: string;
    ctaLabel: string;
    ctaTitle: string;
    ctaText: string;
    readyTitle: string;
    /** Label before the links to the treatments that have no card on the home page. */
    alsoLabel: string;
    /** Home about panel: button to the about page. */
    aboutButton: string;
    /** Home location panel: title of the clinic accessibility list. */
    accessTitle: string;
  };
}

export interface Statement {
  title: string;
  intro: string[];
  levelTitle: string;
  level: string;
  doneTitle: string;
  done: string[];
  testedTitle: string;
  tested: string;
  toolbarTitle: string;
  toolbar: string;
  gapsTitle: string;
  gaps: string[];
  channelsTitle: string;
  channels: string[];
  physicalAlternatives: Partial<Record<'stepFreeEntrance' | 'elevator' | 'accessibleParking' | 'accessibleRestroom' | 'hearingLoop' | 'serviceAnimalsWelcome', string>>;
  physicalTitle: string;
  physicalLabels: Record<
    'stepFreeEntrance' | 'elevator' | 'accessibleParking' | 'accessibleRestroom' | 'hearingLoop' | 'serviceAnimalsWelcome',
    string
  >;
  yes: string;
  no: string;
  contactTitle: string;
  contactText: string;
  coordinator: string;
  responseTime: string;
  updatedLabel: string;
}
