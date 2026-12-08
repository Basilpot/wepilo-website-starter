import type { APIRoute } from 'astro';
import { api, safe } from '../lib/api';
import { categoryUrl, destinationUrl, pageUrl, postUrl, tripUrl } from '../lib/format';
import type { Paginated } from '../lib/types';

const MAX_PAGES = 20;
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

/** Walks every page of a list endpoint (100 per page, capped). */
async function all<T>(load: (page: number) => Promise<Paginated<T>>): Promise<T[]> {
  const first = await safe(load(1), null);
  if (!first) return [];
  const rest = await Promise.all(
    Array.from({ length: Math.min(first.pagination.totalPages, MAX_PAGES) - 1 }, (_, i) => safe(load(i + 2), null)),
  );
  return [first, ...rest].flatMap((l) => l?.data ?? []);
}

export const GET: APIRoute = async ({ site, locals }) => {
  const languages = locals.site?.languages ?? { default: 'en', available: ['en'] };
  const multi = languages.available.length > 1;
  const codes = multi ? languages.available : [languages.default];
  const apiLang = (code: string) => (code === languages.default ? undefined : code);
  // Trips, posts and pages can have their own address in each language, so each is read in
  // every language and matched by id.
  const lists = await Promise.all(
    codes.map(async (code) => {
      const [trips, posts, pages] = await Promise.all([
        all((page) => api.trips({ page, limit: 100 }, apiLang(code))),
        all((page) => api.posts({ page, limit: 100 }, apiLang(code))),
        safe(api.pages(apiLang(code)), []),
      ]);
      return { code, trips, posts, pages };
    }),
  );
  const [places, categories] = await Promise.all([safe(api.locations(undefined), []), safe(api.categories(undefined), [])]);
  const base = lists.find((l) => l.code === languages.default) ?? lists[0];

  type Entry = { paths: Record<string, string>; lastmod?: string };
  const same = (path: string): Entry => ({ paths: Object.fromEntries(codes.map((c) => [c, path])) });
  const perLang = <T extends { id: number; slug: string; updatedAt?: string }>(pick: (l: (typeof lists)[number]) => T[], url: (slug: string) => string) =>
    pick(base).map((r): Entry => ({
      paths: Object.fromEntries(lists.map((l) => [l.code, url(pick(l).find((x) => x.id === r.id)?.slug ?? r.slug)])),
      lastmod: r.updatedAt,
    }));

  const entries: Entry[] = [
    same('/'),
    same('/trips'),
    same('/destinations'),
    same('/categories'),
    same('/blog'),
    same('/contact'),
    ...perLang((l) => l.trips, tripUrl),
    ...perLang((l) => l.posts, postUrl),
    ...perLang((l) => l.pages.filter((p) => (p.defaultSlug ?? p.slug) !== 'contact'), pageUrl),
    ...places.map((p) => same(destinationUrl(p.handle))),
    ...categories.map((c) => same(categoryUrl(c.handle))),
  ];

  const href = (path: string, code: string) =>
    new URL((code === languages.default ? '' : `/${code}`) + (path === '/' && code !== languages.default ? '' : path), site).href;

  const urls = entries.flatMap((e) =>
    codes.map((code) => {
      const alts = multi
        ? codes.map((c) => `\n    <xhtml:link rel="alternate" hreflang="${c}" href="${esc(href(e.paths[c], c))}"/>`).join('') +
          `\n    <xhtml:link rel="alternate" hreflang="x-default" href="${esc(href(e.paths[languages.default], languages.default))}"/>`
        : '';
      return `  <url>\n    <loc>${esc(href(e.paths[code], code))}</loc>${e.lastmod ? `\n    <lastmod>${e.lastmod.slice(0, 10)}</lastmod>` : ''}${alts}\n  </url>`;
    }),
  );

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join('\n')}
</urlset>`;

  return new Response(xml, {
    headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=600' },
  });
};
