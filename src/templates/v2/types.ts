/**
 * Data for the one v2 inner layout (src/templates/v2/Inner.astro): a page head, rows of a heading
 * and content blocks, and the closing panel. A page passes data; it adds no layout of its own.
 */
import type { Block } from '../../content/types';

/** One block in a row's content column. Text may hold Latin runs: they are marked lang="en" on output. */
export type InnerBlock =
  | { type: 'p'; text: string }
  /** A highlighted note (not drawn in Duet; a peach card). */
  | { type: 'note'; text: string; lead?: string }
  /** A pull quote with the quote badge. */
  | { type: 'quote'; text: string }
  /** White card, coral bullets. */
  | { type: 'bullets'; items: { text: string; lead?: string }[] }
  /** White card, rows with a coloured dot; `columns: 2` from the wide desktop layout up. */
  | { type: 'list'; items: string[]; columns?: 1 | 2 }
  /** Tinted cards with a bold term and a sentence. */
  | { type: 'terms'; items: { term: string; text: string }[] }
  /** White card, dated entries on a line. An empty `year` is "today" (the current dot). */
  | { type: 'timeline'; items: { year: string; title: string; place: string }[] }
  | { type: 'chips'; items: string[] }
  /** Photos with captions: a strip on desktop, a mosaic on phones. Keys of site.config images. */
  | { type: 'photos'; items: { image: string; caption: string }[] }
  /** White card of links with an arrow. */
  | { type: 'links'; items: { title: string; href: string }[] }
  /** Treatment-area cards (animal icon, tint, orbit); `page` links to the area's page. */
  | { type: 'cards'; items: { id: string; title: string; page?: string }[] }
  /** Accordion; the first item starts open. */
  | { type: 'faq'; items: { q: string; a: Block[] }[]; tone?: 'navy' }
  /** Yes/no cards (accessibility statement): a label and a pill. */
  | { type: 'access'; items: { label: string; yes: boolean; pill: string }[] }
  /** White card of contact rows: an icon circle and a line, with an optional link at its end. */
  | { type: 'contact'; items: { icon: 'user-round' | 'phone' | 'mail' | 'map-pin'; text: string; link?: { text: string; href: string } }[] }
  /** The appointment request form. */
  | { type: 'form' }
  /** A primary link to the clinic's own booking system (replaces the form). */
  | { type: 'book-external'; label: string; href: string; newWindow: string }
  /** Address card: the address, directions and two navigation buttons. */
  | { type: 'address'; address: string; notes?: string; actions: { label: string; href: string; icon: 'navigation' | 'map-pin'; newWindow: string }[] }
  /** A primary button that opens the accessibility menu. */
  | { type: 'a11y-button'; label: string };

export interface InnerRow {
  heading: string;
  blocks: InnerBlock[];
  /** A large heading on phones (the appointment page's questions). */
  large?: boolean;
}

export type InnerVisual =
  /** The doctor's photo in an arch with one ring (About, topic pages). */
  | { kind: 'doctor'; image: string; focus?: string; focusSm?: string; short?: boolean }
  /** A generated image with two rings. Desktop only: phones show no head image. */
  | { kind: 'scene'; image: string; tint: 'peach' | 'mint' | 'sky' | 'lilac'; crop?: { w: number; h: number; x: number; y: number } };

export interface InnerHead {
  label?: string;
  /** An icon inside the label pill. */
  labelIcon?: 'accessibility';
  title: string;
  /** One paragraph per entry. */
  intro?: string[];
  /** "Back to ..." link above the label (topic pages). */
  back?: { href: string; label: string };
  /** Article head: a long title (smaller on phones) with a back link above it. */
  article?: boolean;
  visual?: InnerVisual;
  /** Statement head (accessibility): the lead is larger and the second paragraph smaller, as drawn. */
  statement?: boolean;
  /** The intro is 600px wide at most (appointment). */
  narrow?: boolean;
}

/** The note under the last row: an optional e-mail line and the date the page was last updated. */
export interface InnerEnd {
  email?: { label: string; address: string };
  updated: { label: string; date: string; iso: string };
}

export interface InnerClosing { label: string; title: string; text: string; cta: string }

export interface InnerPage {
  head: InnerHead;
  rows: InnerRow[];
  /** `false`: no closing panel (accessibility, privacy). A value replaces the default texts. */
  closing?: InnerClosing | false;
  end?: InnerEnd;
  /** `form`: the rows sit in a 12px phone gutter so the form card is wider (appointment). */
  layout?: 'form';
}
