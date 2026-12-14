/**
 * Builds the data (src/templates/v2/types.ts) for each page that uses the v2 inner layout.
 * All text comes from src/content; nothing is written here.
 */
import { site } from '../../site.config';
import { href, topicHref, type Ctx } from '../../i18n';
import type { Block, Topic } from '../../content/types';
import type { InnerBlock, InnerPage, InnerRow } from './types';

/** Consecutive topic blocks of one kind become one block: li → bullets, p with a lead → terms. */
export function topicBlocks(blocks: Block[]): InnerBlock[] {
  const out: InnerBlock[] = [];
  for (const b of blocks) {
    const last = out[out.length - 1];
    if (b.type === 'li' && last?.type === 'bullets') last.items.push({ text: b.text, lead: b.lead });
    else if (b.type === 'li') out.push({ type: 'bullets', items: [{ text: b.text, lead: b.lead }] });
    else if (b.type === 'p' && b.lead && last?.type === 'terms') last.items.push({ term: b.lead, text: b.text });
    else if (b.type === 'p' && b.lead) out.push({ type: 'terms', items: [{ term: b.lead, text: b.text }] });
    else if (b.type === 'note') out.push({ type: 'note', text: b.text, lead: b.lead });
    else out.push({ type: 'p', text: b.text });
  }
  return out;
}

export function aboutPage(ctx: Ctx): InnerPage {
  const { t } = ctx;
  const d = t.doctor;
  const rows: InnerRow[] = [
    { heading: t.ui.nav.about, blocks: [...d.bio.map((text) => ({ type: 'p' as const, text })), { type: 'quote', text: d.philosophy }] },
    ...d.sections.map((s): InnerRow => ({
      heading: s.title,
      blocks: [
        ...s.paragraphs.map((text) => ({ type: 'p' as const, text })),
        ...(s.images?.length ? [{ type: 'photos' as const, items: s.images.map((image) => ({ image, caption: t.images[image] ?? '' })) }] : []),
      ],
    })),
    { heading: t.serviceGroups[0]?.title ?? t.ui.nav.services, blocks: [{ type: 'list', items: t.services.map((s) => s.title), columns: 2 }] },
    { heading: t.ui.credentialsTitle, blocks: [{ type: 'timeline', items: d.education }] },
    { heading: t.ui.positionsTitle, blocks: [{ type: 'timeline', items: d.positions }] },
    { heading: t.ui.membershipsTitle, blocks: [{ type: 'list', items: d.memberships }] },
    { heading: t.ui.publicationsTitle, blocks: [{ type: 'list', items: d.publications }] },
    { heading: t.ui.languagesSpoken, blocks: [{ type: 'chips', items: d.languages }] },
  ];
  return {
    head: {
      label: d.specialty,
      title: d.fullName,
      intro: [d.shortBio],
      visual: { kind: 'doctor', image: site.doctor.aboutPortrait, focus: '50% 12%' },
    },
    // Rows with nothing to show are left out (an empty list in the content hides the section).
    rows: rows.filter((r) => r.blocks.every((b) => !('items' in b) || b.items.length > 0)),
  };
}

export function servicesPage(ctx: Ctx): InnerPage {
  const { t } = ctx;
  const L = t.topicLabels;
  const topicLinks = (kind: 'surgery' | 'guides', list: Topic[]) => list.map((x) => ({ title: x.title, href: topicHref(ctx, kind, x.slug) }));
  return {
    head: {
      label: t.doctor.specialty,
      title: t.ui.nav.services,
      intro: [t.doctor.intro],
      visual: { kind: 'scene', image: 'v2-head-services', tint: 'mint', crop: { w: 368, h: 461, x: -29, y: -77 } },
    },
    rows: [
      ...t.serviceGroups.map((g): InnerRow => ({
        heading: g.title,
        blocks: [{ type: 'cards', items: t.services.filter((s) => s.group === g.id).map((s) => ({ id: s.id, title: s.title, page: s.page })) }],
      })),
      { heading: L.surgeriesTitle, blocks: [{ type: 'p', text: L.surgeriesIntro }, { type: 'links', items: topicLinks('surgery', t.surgeries) }] },
      { heading: L.guidesTitle, blocks: [{ type: 'p', text: L.guidesIntro }, { type: 'links', items: topicLinks('guides', t.guides) }] },
    ],
  };
}

export function topicPage(ctx: Ctx, topic: Topic): InnerPage {
  const { t } = ctx;
  const L = t.topicLabels;
  const guide = ctx.topic?.kind === 'guides';
  const rows: InnerRow[] = topic.sections.map((s) => ({ heading: s.h, blocks: topicBlocks(s.blocks) }));
  if (topic.faq.length) rows.push({ heading: L.faqTitle, blocks: [{ type: 'faq', items: topic.faq }] });
  return {
    head: {
      label: guide ? L.guideLabel : L.surgeryLabel,
      title: topic.title,
      intro: topic.intro.map((b) => b.text),
      back: { href: href(ctx, 'services'), label: L.backToServices },
      article: true,
      visual: { kind: 'doctor', image: site.doctor.aboutPortrait, focus: '50% 30%', short: true },
    },
    rows,
    // Guides end with their own question; surgeries use the clinic's standard closing.
    closing: guide ? { label: t.journey.ctaLabel, title: t.guidesClosing.title, text: t.guidesClosing.text, cta: t.guidesClosing.cta } : undefined,
  };
}
