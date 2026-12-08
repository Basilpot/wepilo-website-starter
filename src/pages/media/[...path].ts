import type { APIRoute } from 'astro';
import { env, waitUntil } from 'cloudflare:workers';
import { MEDIA } from '../../lib/api';
import { WIDTHS } from '../../lib/images';

/**
 * Serves the agency's images from this site's address: /media/x.jpg is fetched from the
 * Wepilo API's /media/x.jpg and cached at the edge. Only GET/HEAD, only that one folder.
 *
 * /media/x.jpg?w=640 is the same image resized (Cloudflare Images binding) to one of WIDTHS,
 * as AVIF or WebP when the browser takes them. Resized copies are kept in the edge cache, so
 * each size is made once per format.
 */
const YEAR = 'public, max-age=31536000, immutable';

export const GET: APIRoute = async ({ params, request }) => {
  const path = params.path ?? '';
  if (!env.WEPILO_MEDIA_ID || !path || path.includes('..')) return new Response('Not found', { status: 404 });
  const url = new URL(request.url);
  const w = Number(url.searchParams.get('w'));
  const resize = WIDTHS.includes(w as (typeof WIDTHS)[number]) && /\.(jpe?g|png|webp)$/i.test(path);

  if (resize && env.IMAGES) {
    const accept = request.headers.get('accept') ?? '';
    const format = accept.includes('image/avif') ? 'image/avif' : accept.includes('image/webp') ? 'image/webp' : 'image/jpeg';
    const cache = (caches as unknown as { default: Cache }).default;
    const key = new Request(`${url.origin}/media/${path}?w=${w}&f=${format.split('/')[1]}`);
    const hit = await cache.match(key);
    if (hit) return hit;

    const original = await fetch(MEDIA + path, { cf: { cacheTtl: 60 * 60 * 24 * 30, cacheEverything: true } } as RequestInit);
    if (!original.ok || !original.body) return new Response('Not found', { status: original.status === 404 ? 404 : 502 });
    try {
      const out = await env.IMAGES.input(original.body)
        .transform({ width: w, fit: 'scale-down' })
        .output({ format, quality: format === 'image/avif' ? 60 : 78 });
      const res = out.response();
      const headers = new Headers({ 'content-type': format, 'cache-control': YEAR, vary: 'accept', 'x-content-type-options': 'nosniff' });
      const body = await res.arrayBuffer();
      const done = new Response(body, { status: 200, headers });
      waitUntil(cache.put(key, done.clone()));
      return done;
    } catch (err) {
      console.error('[media] resize failed', path, w, err instanceof Error ? err.message : err);
      // Fall through to the original.
    }
  }

  const upstream = await fetch(MEDIA + path, {
    cf: { cacheTtl: 60 * 60 * 24 * 30, cacheEverything: true },
  } as RequestInit);
  if (!upstream.ok) return new Response('Not found', { status: upstream.status === 404 ? 404 : 502 });
  const headers = new Headers();
  for (const h of ['content-type', 'content-length', 'etag', 'last-modified']) {
    const v = upstream.headers.get(h);
    if (v) headers.set(h, v);
  }
  headers.set('cache-control', upstream.headers.get('cache-control') ?? 'public, max-age=2592000, immutable');
  headers.set('x-content-type-options', 'nosniff');
  return new Response(upstream.body, { status: 200, headers });
};
