import { site } from '../site.config';
import { bookLink, canonicalHref, pageCtxs, topicOf, whatsappHref, type Ctx } from '../i18n';

/** llms.txt (llmstxt.org): a plain-text map of the site for AI assistants. Every label is an existing content string. */
export const GET = () => {
  const ctxs = pageCtxs().filter((c) => c.lang === site.languages[0]);
  const t = ctxs[0].t;
  const link = (title: string, c: Ctx, note?: string) => `- [${title}](${canonicalHref(c)})${note ? `: ${note}` : ''}`;
  const main: Record<Ctx['page'], string | undefined> = {
    home: t.meta.description, about: t.doctor.shortBio, services: t.doctor.intro, appointment: t.appointment.intro,
    accessibility: t.statement.intro[0], privacy: undefined,
  };
  const topics = (kind: 'surgery' | 'guides') => ctxs.filter((c) => c.topic?.kind === kind).map((c) => link(topicOf(c)!.title, c, topicOf(c)!.intro[0]?.text));
  const book = bookLink(ctxs[0]);
  const bookUrl = book.external ? book.href : canonicalHref(ctxs.find((c) => c.page === 'appointment' && !c.topic)!);
  const facts = [
    t.doctor.specialty,
    `${t.ui.address}: ${t.address.street}, ${t.address.city}`,
    `${t.ui.callFull}: ${site.contact.phone}`,
    whatsappHref() && `${t.ui.whatsapp}: ${whatsappHref()}`,
    `${t.ui.email}: ${site.contact.email}`,
    `${t.ui.languagesSpoken}: ${t.doctor.languages.join(', ')}`,
    `${t.ui.book}: ${bookUrl}`,
  ].filter(Boolean).map((x) => `- ${x}`);
  const sections = [
    `# ${t.meta.siteName}`,
    `> ${t.meta.description}`,
    facts.join('\n'),
    `## ${t.ui.footerNav}\n${ctxs.filter((c) => !c.topic).map((c) => link(t.ui.nav[c.page], c, main[c.page])).join('\n')}`,
    `## ${t.topicLabels.surgeriesTitle}\n${topics('surgery').join('\n')}`,
    `## ${t.topicLabels.guidesTitle}\n${topics('guides').join('\n')}`,
    t.ui.medicalDisclaimer,
  ];
  return new Response(`${sections.join('\n\n')}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
