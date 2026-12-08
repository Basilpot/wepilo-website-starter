import { waitUntil } from 'cloudflare:workers';
import { defineMiddleware } from 'astro:middleware';
import type { APIContext, MiddlewareNext } from 'astro';
import { api, ApiError, safe } from './lib/api';
import { catalog } from './lib/catalog';

/** Permanent redirects from a previous site's URLs, e.g. [/^\/tours(\/.*)?$/, '/trips$1']. */
const MOVED: [RegExp, string][] = [];

const MAINTENANCE = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Back soon</title><style>body{font:18px/1.5 system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;margin:0;padding:24px;text-align:center;color:#14202b}</style></head><body><main><h1>We'll be back soon</h1><p>The site is briefly unavailable. Please try again later.</p></main></body></html>`;

/**
 * Pages depend only on their URL (no cookies), so rendered pages are kept in Cloudflare's edge
 * cache. For a minute a page is served as stored; after that the stored copy still answers at
 * once while a fresh one renders in the background, so edits in Wepilo show on the next visit.
 */
const FRESH_MS = 60_000;
const KEEP_SECONDS = 7 * 86_400;
const STORED = 'x-page-stored';

export const onRequest = defineMiddleware(async (ctx, next) => {
  const { pathname } = ctx.url;
  // Images need neither the site settings nor the page cache (they cache themselves).
  if (pathname.startsWith('/media/')) return next();
  const cacheable = !import.meta.env.DEV && ctx.request.method === 'GET' && !pathname.startsWith('/_') && !pathname.startsWith('/api/') && pathname !== '/404' && typeof caches !== 'undefined';
  if (!cacheable) return render(ctx, next);

  const cache = (caches as unknown as { default: Cache }).default;
  const key = new Request(ctx.url.href, { method: 'GET' });
  const hit = await cache.match(key);
  if (hit) {
    const age = Date.now() - Number(hit.headers.get(STORED) ?? 0);
    if (age > FRESH_MS) waitUntil(store(cache, key, render(ctx, next)).catch(() => undefined));
    return forBrowser(hit, age > FRESH_MS ? 'STALE' : 'HIT');
  }
  const res = await render(ctx, next);
  if (!storable(res)) return res;
  waitUntil(store(cache, key, Promise.resolve(res.clone())).catch(() => undefined));
  return forBrowser(res, 'MISS');
});

/** Only full pages that say a shared cache may keep them (see render: s-maxage). */
const storable = (res: Response) => res.status === 200 && /s-maxage=/.test(res.headers.get('cache-control') ?? '') && !res.headers.has('set-cookie');

async function store(cache: Cache, key: Request, pending: Promise<Response>) {
  const res = await pending;
  if (!storable(res)) return;
  const copy = new Response(res.body, res);
  copy.headers.set('cache-control', `public, max-age=${KEEP_SECONDS}`);
  copy.headers.set(STORED, String(Date.now()));
  await cache.put(key, copy);
}

/** What the browser gets: always recheck (max-age=0), plus whether the edge copy was used. */
function forBrowser(res: Response, state: string) {
  const out = new Response(res.body, res);
  out.headers.set('cache-control', 'public, max-age=0, must-revalidate');
  out.headers.delete(STORED);
  out.headers.set('x-edge-cache', state);
  return out;
}

async function render(ctx: APIContext, next: MiddlewareNext): Promise<Response> {
  const { pathname, search } = ctx.url;
  const isPage = (ctx.request.method === 'GET' || ctx.request.method === 'HEAD') && !pathname.startsWith('/_') && !pathname.startsWith('/api/');

  if (isPage) {
    for (const [re, to] of MOVED) if (re.test(pathname)) return ctx.redirect(pathname.replace(re, to) + search, 301);
    if (pathname.length > 1 && pathname.endsWith('/')) return ctx.redirect(pathname.replace(/\/+$/, '') + search, 301);
  }

  try {
    // The default language lives at the root; others under /{lang}/.
    // Fetched side by side: the default site, the currency and, when the path looks like a
    // language (/de/...), that language's site too.
    const reentry0 = pathname === '/404';
    const maybeLang = /^[a-z]{2,3}(-[A-Za-z]{2,4})?$/.test(pathname.split('/')[1] ?? '') ? pathname.split('/')[1] : null;
    // Every page's header needs the catalog: start it now, alongside the site settings.
    if (isPage && !reentry0) void catalog(maybeLang ?? undefined).catch(() => undefined);
    const [defaultSite, currency, langSite] = await Promise.all([
      safe(api.site(undefined), null),
      safe(api.currency(), 'USD'),
      maybeLang ? safe(api.site(maybeLang), null) : Promise.resolve(null),
    ]);
    const languages = defaultSite?.languages ?? { default: 'en', available: ['en'] };
    // Not-found pages re-enter here as /404: keep the language of the page that was asked for.
    const reentry = pathname === '/404' && !!ctx.locals.apiLang;
    const first = reentry ? ctx.locals.apiLang! : (pathname.split('/')[1] ?? '');
    const isLang = first !== languages.default && languages.available.includes(first);

    ctx.locals.lang = isLang ? first : languages.default;
    ctx.locals.apiLang = isLang ? first : undefined;
    ctx.locals.prefix = isLang ? `/${first}` : '';
    ctx.locals.path = isLang && !reentry ? pathname.slice(first.length + 1) || '/' : pathname;
    ctx.locals.site = isLang ? ((first === maybeLang ? langSite : await safe(api.site(first), null)) ?? defaultSite) : defaultSite;
    ctx.locals.currency = currency;

    // /en/... for the default language goes to the root.
    if (isPage && first === languages.default && languages.available.length > 1) {
      return ctx.redirect((pathname.slice(first.length + 1) || '/') + search, 301);
    }

    let res = isLang && !reentry ? await next(ctx.locals.path + search) : await next();
    try {
      res.headers.set('x-hq', '1');
      res.headers.delete('x-hq');
    } catch {
      res = new Response(res.body, res); // e.g. Response.redirect has immutable headers
    }
    if (ctx.request.method === 'GET' && res.status === 200 && !res.headers.has('cache-control')) {
      // Content is edited in Wepilo: browsers always recheck, shared caches keep a page for a minute at most.
      res.headers.set('cache-control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=30');
    }
    return res;
  } catch (err) {
    if (err instanceof ApiError && err.status === 402) {
      return new Response(MAINTENANCE, { status: 503, headers: { 'content-type': 'text/html; charset=utf-8', 'retry-after': '3600', 'cache-control': 'no-store' } });
    }
    throw err;
  }
}
