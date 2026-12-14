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
  | { type: 'faq'; items: { q: string; a: Block[] }[] };

export interface InnerRow { heading: string; blocks: InnerBlock[] }

export type InnerVisual =
  /** The doctor's photo in an arch with one ring (About, topic pages). */
  | { kind: 'doctor'; image: string; focus?: string; focusSm?: string; short?: boolean }
  /** A generated image with two rings. Desktop only: phones show no head image. */
  | { kind: 'scene'; image: string; tint: 'peach' | 'mint' | 'sky' | 'lilac'; crop?: { w: number; h: number; x: number; y: number } };

export interface InnerHead {
  label?: string;
  title: string;
  /** One paragraph per entry. */
  intro?: string[];
  /** "Back to ..." link above the label (topic pages). */
  back?: { href: string; label: string };
  /** Article head: a long title (smaller on phones) with a back link above it. */
  article?: boolean;
  visual?: InnerVisual;
}

export interface InnerClosing { label: string; title: string; text: string; cta: string }

export interface InnerPage {
  head: InnerHead;
  rows: InnerRow[];
  /** `false`: no closing panel (accessibility, privacy). A value replaces the default texts. */
  closing?: InnerClosing | false;
}
