/**
 * The site's only server code: POST /api/appointment emails an appointment request to the clinic
 * (site.config.ts → contact.email) through Cloudflare Email Service. Everything else is a static file.
 * Nothing is stored, and logs hold error codes only, never what the person wrote.
 */
import { site } from '../src/site.config';
import he from '../src/content/he';

interface Message { to: string; from: { email: string; name: string }; subject: string; text: string }
export interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  EMAIL: { send(message: Message): Promise<unknown> };
  LIMIT: { limit(options: { key: string }): Promise<{ success: boolean }> };
}

const a = he.appointment;
const SUBJECTS = [...he.services.map((s) => s.title), a.serviceOther];
const MAX_BODY = 10_000; // bytes; a real request is under 2 KB

/** The form's script asks for JSON. Without JavaScript the browser shows the answer itself, so it gets a sentence. */
function answer(request: Request, status: number, text: string) {
  const json = request.headers.get('accept')?.includes('application/json');
  return new Response(json ? JSON.stringify({ ok: status === 200 }) : text, {
    status,
    headers: { 'content-type': json ? 'application/json' : 'text/plain; charset=utf-8', 'cache-control': 'no-store' },
  });
}

async function appointment(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'POST') return new Response(null, { status: 405, headers: { allow: 'POST' } });
  // Only the site's own form: browsers always send Origin with a POST.
  if (request.headers.get('origin') !== new URL(request.url).origin) return answer(request, 403, a.error);
  const { success } = await env.LIMIT.limit({ key: request.headers.get('cf-connecting-ip') ?? 'unknown' });
  if (!success) return answer(request, 429, a.error);

  const body = await request.arrayBuffer();
  if (body.byteLength > MAX_BODY) return answer(request, 413, a.error);
  let data: FormData;
  try {
    data = await new Response(body, { headers: { 'content-type': request.headers.get('content-type') ?? '' } }).formData();
  } catch {
    return answer(request, 400, a.error);
  }
  /** One line of text: no line breaks, so nobody can add lines to the email. */
  const field = (name: string) => {
    const v = data.get(name);
    return typeof v === 'string' ? v.replace(/[\p{Cc}\p{Zl}\p{Zp}\s]+/gu, ' ').trim() : '';
  };

  if (field('website_hp')) return answer(request, 200, a.success); // a bot: say thanks, send nothing
  const name = field('name');
  const phone = field('phone');
  const preferred = field('preferred');
  const service = field('service');
  const valid =
    name.length > 0 && name.length <= 100 &&
    /^[0-9+\-\s()]{9,20}$/.test(phone) &&
    a.preferredOptions.includes(preferred) &&
    SUBJECTS.includes(service) &&
    data.has('consent');
  if (!valid) return answer(request, 400, a.error);

  try {
    await env.EMAIL.send({
      to: site.contact.email,
      from: { email: `form@${new URL(site.url).hostname}`, name: he.meta.siteName },
      subject: a.formTitle, // no name here: subjects show on locked phone screens
      text: [`${a.name}: ${name}`, `${a.phone}: ${phone}`, `${a.preferred}: ${preferred}`, `${a.service}: ${service}`].join('\n'),
    });
  } catch (e) {
    console.error('appointment email failed:', (e as { code?: string }).code ?? (e as Error).name);
    return answer(request, 502, a.error);
  }
  return answer(request, 200, a.success);
}

export default {
  fetch(request: Request, env: Env): Promise<Response> {
    return new URL(request.url).pathname === '/api/appointment' ? appointment(request, env) : env.ASSETS.fetch(request);
  },
};
