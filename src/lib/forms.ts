import { ApiError } from './api';

/** Reads a urlencoded/multipart or JSON body into flat string fields. */
export async function readFields(request: Request): Promise<Record<string, string>> {
  const type = request.headers.get('content-type') ?? '';
  const out: Record<string, string> = {};
  if (type.includes('application/json')) {
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    for (const [k, v] of Object.entries(body)) if (typeof v === 'string' || typeof v === 'number') out[k] = String(v).trim();
  } else {
    const form = await request.formData().catch(() => null);
    form?.forEach((v, k) => {
      if (typeof v === 'string') out[k] = v.trim();
    });
  }
  return out;
}

const wantsJson = (request: Request) => (request.headers.get('accept') ?? '').includes('application/json');

/** JSON for fetch() callers; a redirect back to the page for plain form posts. */
export function reply(request: Request, status: number, message: string, form: string, back = '/') {
  if (wantsJson(request)) return Response.json({ message }, { status });
  const target = new URL(request.headers.get('referer') ?? back, request.url);
  if (target.origin !== new URL(request.url).origin) target.href = new URL(back, request.url).href;
  target.searchParams.set(form, status < 400 ? 'sent' : 'error');
  target.hash = form;
  return new Response(null, { status: 303, headers: { location: target.href } });
}

export function failure(err: unknown) {
  console.error('[site] form', err instanceof Error ? err.message : err);
  if (err instanceof ApiError && err.status === 429) return { status: 429, message: 'Too many requests. Please try again in a minute.' };
  if (err instanceof ApiError && err.status >= 400 && err.status < 500) return { status: 400, message: err.message };
  return { status: 502, message: 'We could not send that just now. Please try again shortly.' };
}

export const isEmail = (s: string | undefined) => !!s && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) && s.length <= 254;
