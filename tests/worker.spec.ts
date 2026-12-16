/** The appointment function (worker/index.ts): what it emails, and what it refuses. No email is sent. */
import { test, expect } from '@playwright/test';
import worker, { type Env } from '../worker/index';
import he from '../src/content/he';
import { site } from '../src/site.config';

const A = he.appointment;
const URL_ = 'https://clinic.test/api/appointment';
const GOOD = { name: 'דנה לוי', phone: '050-1234567', preferred: A.preferredOptions[1], service: he.services[0].title, consent: 'on' };

async function send(fields: Record<string, string>, o: { origin?: string | null; accept?: string; method?: string; limited?: boolean; fails?: boolean } = {}) {
  const sent: Parameters<Env['EMAIL']['send']>[0][] = [];
  const env: Env = {
    ASSETS: { fetch: async () => new Response('static') },
    EMAIL: { send: async (m) => { if (o.fails) throw Object.assign(new Error('x'), { code: 'E_DELIVERY_FAILED' }); sent.push(m); } },
    LIMIT: { limit: async () => ({ success: !o.limited }) },
  };
  const body = new FormData();
  for (const [k, v] of Object.entries(fields)) body.set(k, v);
  const method = o.method ?? 'POST';
  const headers = new Headers({ accept: o.accept ?? 'application/json' });
  if (o.origin !== null) headers.set('origin', o.origin ?? 'https://clinic.test');
  const res = await worker.fetch(new Request(URL_, { method, headers, body: method === 'POST' ? body : undefined }), env);
  return { status: res.status, text: await res.text(), sent };
}

test('a request reaches the clinic with only what the form asks', async () => {
  const r = await send(GOOD);
  expect(r.status).toBe(200);
  expect(r.sent).toHaveLength(1);
  expect(r.sent[0].to).toBe(site.contact.email);
  expect(r.sent[0].from.email).toBe(`form@${new URL(site.url).hostname}`);
  expect(r.sent[0].subject).not.toContain(GOOD.name);
  expect(r.sent[0].text).toBe(`${A.name}: ${GOOD.name}\n${A.phone}: ${GOOD.phone}\n${A.preferred}: ${GOOD.preferred}\n${A.service}: ${GOOD.service}`);
});

test('every time and subject the form offers is accepted', async () => {
  for (const preferred of A.preferredOptions) expect((await send({ ...GOOD, preferred })).status).toBe(200);
  for (const service of [...he.services.map((s) => s.title), A.serviceOther]) expect((await send({ ...GOOD, service })).status, service).toBe(200);
});

test('line breaks in a field cannot add lines to the email', async () => {
  const r = await send({ ...GOOD, name: 'דנה\r\nטלפון: 000\u2028x' });
  expect(r.sent[0].text.split(/[\r\n\u2028]/)).toHaveLength(4);
});

test('bad requests are refused and nothing is sent', async () => {
  const { consent, ...noConsent } = GOOD;
  for (const [what, fields, options, status] of [
    ['no name', { ...GOOD, name: ' ' }, {}, 400],
    ['long name', { ...GOOD, name: 'א'.repeat(101) }, {}, 400],
    ['bad phone', { ...GOOD, phone: 'call me' }, {}, 400],
    ['a subject the form does not offer', { ...GOOD, service: 'free text' }, {}, 400],
    ['a time the form does not offer', { ...GOOD, preferred: 'free text' }, {}, 400],
    ['no consent', noConsent, {}, 400],
    ['too big', { ...GOOD, extra: 'x'.repeat(11_000) }, {}, 413],
    ['another site', GOOD, { origin: 'https://evil.test' }, 403],
    ['no origin', GOOD, { origin: null }, 403],
    ['too many', GOOD, { limited: true }, 429],
    ['GET', GOOD, { method: 'GET' }, 405],
  ] as const) {
    const r = await send(fields, options);
    expect(r.status, what).toBe(status);
    expect(r.sent, what).toHaveLength(0);
  }
});

test('a bot that fills the hidden field is thanked, and nothing is sent', async () => {
  const r = await send({ ...GOOD, website_hp: 'x' });
  expect(r.status).toBe(200);
  expect(r.sent).toHaveLength(0);
});

test('when the email fails the form hears about it', async () => {
  expect((await send(GOOD, { fails: true })).status).toBe(502);
});

test('without JavaScript the person reads a sentence, not code', async () => {
  expect((await send(GOOD, { accept: 'text/html' })).text).toBe(A.success);
  expect((await send(GOOD, { accept: 'text/html', fails: true })).text).toBe(A.error);
});
