/**
 * Structured data (JSON-LD, schema.org) for every indexable page, from existing content only.
 * One @graph per page; the @ids are stable, so search engines join the pages into one entity graph.
 */
import { site } from './site.config';
import { canonicalHref, mapsHref, topicOf, updatedOf, type Ctx } from './i18n';
import type { Block } from './content/types';

const origin = new URL(site.url).origin;
const ID = { website: `${origin}/#website`, clinic: `${origin}/#clinic`, doctor: `${origin}/#doctor` };
const ref = (id: string) => ({ '@id': id });

/** The text of an answer as shown: a bold lead, then the text; one paragraph per line. */
const answer = (blocks: Block[]) => blocks.map((b) => (b.lead ? `${b.lead}: ${b.text}` : b.text)).join('\n');

/** Questions the page shows: the home and appointment pages show the clinic's; topic pages show their own. */
function faqOf(ctx: Ctx) {
  const topic = topicOf(ctx);
  if (topic) return topic.faq.map((f) => ({ q: f.q, a: answer(f.a) }));
  return ctx.page === 'home' || ctx.page === 'appointment' ? ctx.t.faq.map((f) => ({ q: f.q, a: f.a })) : [];
}

/** `name`, `description`: the page's title and search description. `image`: absolute URL of the share image (the doctor's portrait). */
export function jsonLd(ctx: Ctx, { name, description, image }: { name: string; description: string; image?: string }) {
  const { t, lang } = ctx;
  const d = t.doctor;
  const url = canonicalHref(ctx);
  const topic = topicOf(ctx);
  const places = [...new Set(d.education.map((e) => e.place))];

  const graph: object[] = [
    { '@type': 'WebSite', '@id': ID.website, name: t.meta.siteName, url: `${origin}/`, inLanguage: lang, publisher: ref(ID.clinic) },
    {
      '@type': 'MedicalClinic', '@id': ID.clinic, name: t.meta.siteName, url: `${origin}/`,
      telephone: site.contact.phoneHref, email: site.contact.email, image,
      address: { '@type': 'PostalAddress', streetAddress: t.address.postal.street, addressLocality: t.address.postal.locality, addressCountry: 'IL' },
      medicalSpecialty: 'https://schema.org/Otolaryngologic', hasMap: mapsHref(),
      founder: ref(ID.doctor), employee: ref(ID.doctor),
    },
    {
      '@type': 'Person', '@id': ID.doctor, name: d.fullName, jobTitle: d.specialty, description: d.shortBio, image,
      url: canonicalHref({ ...ctx, page: 'about', topic: undefined }),
      alumniOf: places.map((p) => ({ '@type': 'Organization', name: p })),
      memberOf: d.memberships.map((m) => ({ '@type': 'Organization', name: m })),
      knowsLanguage: d.languages.map((l) => ({ '@type': 'Language', name: l })),
      worksFor: ref(ID.clinic),
    },
  ];

  const kinds: Partial<Record<Ctx['page'], string>> = { about: 'AboutPage', services: 'CollectionPage', appointment: 'ContactPage' };
  const page: Record<string, unknown> = {
    '@type': topic ? 'MedicalWebPage' : kinds[ctx.page] ?? 'WebPage', '@id': `${url}#webpage`,
    name, description, url, inLanguage: lang, isPartOf: ref(ID.website), dateModified: updatedOf(ctx),
  };
  if (topic) page.author = ref(ID.doctor);
  if (ctx.page === 'about') page.mainEntity = ref(ID.doctor);
  if (ctx.page === 'home') page.about = ref(ID.clinic);
  graph.push(page);

  if (ctx.page !== 'home') {
    const trail = [{ name: t.ui.nav.home, url: canonicalHref({ ...ctx, page: 'home', topic: undefined }) }];
    if (topic) trail.push({ name: t.ui.nav.services, url: canonicalHref({ ...ctx, page: 'services', topic: undefined }) });
    trail.push({ name: topic ? topic.title : t.ui.nav[ctx.page], url });
    page.breadcrumb = ref(`${url}#breadcrumb`);
    graph.push({
      '@type': 'BreadcrumbList', '@id': `${url}#breadcrumb`,
      itemListElement: trail.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: c.url })),
    });
  }

  const faq = faqOf(ctx);
  if (faq.length) {
    graph.push({
      '@type': 'FAQPage', '@id': `${url}#faq`, url, inLanguage: lang, isPartOf: ref(`${url}#webpage`),
      mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
    });
  }
  return { '@context': 'https://schema.org', '@graph': graph };
}

/** For `<script type="application/ld+json" set:html>`: every `<` is escaped, so the data can never close the tag. */
export const serialize = (data: object) => JSON.stringify(data).replace(/</g, '\\u003c');
