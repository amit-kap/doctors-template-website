/**
 * Builds the data (src/templates/v2/types.ts) for each page that uses the v2 inner layout.
 * All text comes from src/content; nothing is written here.
 */
import { site } from '../../site.config';
import { bookLink, formatDate, href, mapsHref, topicHref, wazeHref, type Ctx } from '../../i18n';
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

/** Accessibility statement (Regulation 35ה): every required part comes from content `statement` and site.config. */
export function accessibilityPage(ctx: Ctx): InnerPage {
  const { t } = ctx;
  const s = t.statement;
  const acc = site.accessibility;
  const phys = Object.entries(acc.physical) as [keyof typeof s.physicalLabels, boolean][];
  const alternatives = phys.filter(([k, v]) => !v && s.physicalAlternatives[k]).map(([k]) => `${s.physicalLabels[k]}: ${s.physicalAlternatives[k]}`);
  const address = `${t.address.street}, ${t.address.city}`;
  return {
    head: {
      label: t.ui.accessibleSiteLong,
      labelIcon: 'accessibility',
      title: s.title,
      intro: s.intro,
      statement: true,
      visual: { kind: 'scene', image: 'v2-head-accessibility', tint: 'lilac', crop: { w: 353, h: 442, x: -28, y: -58 } },
    },
    rows: [
      { heading: s.levelTitle, blocks: [{ type: 'p', text: s.level }] },
      { heading: s.doneTitle, blocks: [{ type: 'list', items: s.done }] },
      { heading: s.testedTitle, blocks: [{ type: 'p', text: s.tested }] },
      { heading: s.toolbarTitle, blocks: [{ type: 'p', text: s.toolbar }, { type: 'a11y-button', label: t.a11y.open }] },
      { heading: s.gapsTitle, blocks: [{ type: 'list', items: s.gaps }] },
      {
        heading: s.physicalTitle,
        blocks: [
          { type: 'p', text: `${address}.${t.address.notes ? ` ${t.address.notes}` : ''}` },
          { type: 'access', items: phys.map(([k, v]) => ({ label: s.physicalLabels[k], yes: v, pill: v ? s.yes : s.no })) },
          ...(alternatives.length ? [{ type: 'list' as const, items: alternatives }] : []),
        ],
      },
      { heading: s.channelsTitle, blocks: [{ type: 'list', items: s.channels }] },
      {
        heading: s.contactTitle,
        blocks: [
          { type: 'p', text: s.contactText },
          {
            type: 'contact',
            items: [
              { icon: 'user-round', text: s.coordinator },
              { icon: 'phone', text: `${t.ui.call}:`, link: { text: acc.coordinatorPhone, href: `tel:${acc.coordinatorPhone.replace(/[^0-9+]/g, '')}` } },
              { icon: 'mail', text: `${t.ui.email}:`, link: { text: acc.coordinatorEmail, href: `mailto:${acc.coordinatorEmail}` } },
              { icon: 'map-pin', text: `${t.ui.address}: ${address}` },
            ],
          },
          { type: 'p', text: s.responseTime },
        ],
      },
    ],
    closing: false,
    end: { updated: { label: s.updatedLabel, date: formatDate(acc.statementUpdated, ctx.lang), iso: acc.statementUpdated } },
  };
}

export function privacyPage(ctx: Ctx): InnerPage {
  const { t } = ctx;
  const p = t.privacy;
  return {
    head: { title: p.title, visual: { kind: 'scene', image: 'v2-head-privacy', tint: 'mint', crop: { w: 384, h: 481, x: -69, y: -97 } } },
    rows: p.sections.map((sec): InnerRow => ({ heading: sec.h, blocks: sec.p.map((text) => ({ type: 'p' as const, text })) })),
    closing: false,
    end: {
      email: { label: t.ui.email, address: site.contact.email },
      updated: { label: p.updated, date: formatDate(site.accessibility.statementUpdated, ctx.lang), iso: site.accessibility.statementUpdated },
    },
  };
}

/** Appointment: contact buttons in the head (slot), the request form (or the clinic's own booking system), address and questions. */
export function appointmentPage(ctx: Ctx): InnerPage {
  const { t } = ctx;
  const a = t.appointment;
  const book = bookLink(ctx);
  return {
    head: {
      label: t.doctor.specialty,
      title: a.title,
      intro: [a.intro],
      narrow: true,
      visual: { kind: 'scene', image: 'v2-head-appointment', tint: 'peach', crop: { w: 338, h: 423, x: -21, y: -39 } },
    },
    layout: 'form',
    rows: [
      { heading: a.formTitle, blocks: [book.external ? { type: 'book-external', label: a.externalText, href: book.href, newWindow: t.ui.newWindow } : { type: 'form' }] },
      {
        heading: t.ui.address,
        blocks: [{
          type: 'address',
          address: `${t.address.street}, ${t.address.city}`,
          notes: t.address.notes || undefined,
          actions: [
            { label: t.ui.openWaze, href: wazeHref(), icon: 'navigation', newWindow: t.ui.newWindow },
            { label: t.ui.openMaps, href: mapsHref(), icon: 'map-pin', newWindow: t.ui.newWindow },
          ],
        }],
      },
      { heading: t.ui.faqTitle, large: true, blocks: [{ type: 'faq', tone: 'navy', items: t.faq.map((f) => ({ q: f.q, a: [{ type: 'p' as const, text: f.a }] })) }] },
    ],
    closing: false,
  };
}
