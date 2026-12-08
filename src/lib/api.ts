import { env } from 'cloudflare:workers';
import type { Departure, InfoPage, Paginated, Post, Review, Site, Taxon, Testimonial, Trip, FeaturedTag, Product } from './types';

/**
 * Wepilo public website API, called only from server code.
 * Uses WEPILO_API_KEY (a Worker secret) when it is set, otherwise the public tenant slug.
 */
const BASE = (env.WEPILO_API_URL || 'https://api.wepilo.app/api/v1').replace(/\/$/, '');

/**
 * Images live in the agency's folder on the API (/media/file/tenants/<id>/). Pages show them
 * as this site's /media/<file> instead (src/pages/media/[...path].ts proxies them), so "open
 * image in new tab" and image search show this site's domain. Absolute in production, for social
 * cards and structured data.
 */
export const MEDIA = `${new URL(BASE).origin}/media/file/tenants/${env.WEPILO_MEDIA_ID}/`;
const SITE_MEDIA = (import.meta.env.DEV ? '' : import.meta.env.SITE.replace(/\/$/, '')) + '/media/';
const SLUG = env.WEPILO_TENANT_SLUG;

/** Safe to expose to the browser: base URL and public tenant slug (never the API key). */
export const PUBLIC_API = { base: BASE, tenant: SLUG } as const;

/** Cache lifetimes in seconds. Short, so edits in Wepilo show on the site within a minute. */
export const TTL = { content: 60, departures: 60 } as const;
/** The in-memory copy only saves refetching within one page render and requests just after it. */
const MEMO_SECONDS = 10;

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public code?: string,
  ) {
    super(message);
  }
}

function headers(json = false): Record<string, string> {
  const h: Record<string, string> = env.WEPILO_API_KEY ? { 'x-api-key': env.WEPILO_API_KEY } : { 'x-tenant-slug': SLUG };
  if (json) h['content-type'] = 'application/json';
  return h;
}

// Per-isolate memo, so one page render (and nearby requests) don't refetch the same thing.
const memo = new Map<string, { until: number; value: Promise<unknown> }>();

async function request<T>(path: string, ttl: number): Promise<T> {
  const res = await fetch(BASE + path, {
    headers: headers(),
    // Edge cache for the subrequest (Cloudflare); bounded by the same TTL.
    cf: { cacheTtl: ttl, cacheEverything: true },
  } as RequestInit);
  const text = await res.text();
  let body: { error?: string; code?: string } = {};
  try {
    body = JSON.parse(env.WEPILO_MEDIA_ID ? text.replaceAll(MEDIA, SITE_MEDIA) : text);
  } catch {
    /* not JSON: keep the empty body */
  }
  if (!res.ok) throw new ApiError(res.status, body.error ?? res.statusText, body.code);
  return body as T;
}

function get<T>(path: string, query: Record<string, string | number | undefined | null> = {}, ttl: number = TTL.content): Promise<T> {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
  const url = qs.size ? `${path}?${qs}` : path;
  const now = Date.now();
  const hit = memo.get(url);
  if (hit && hit.until > now) return hit.value as Promise<T>;
  const value = request<T>(url, ttl);
  memo.set(url, { until: now + Math.min(ttl, MEMO_SECONDS) * 1000, value });
  value.catch(() => memo.delete(url));
  if (memo.size > 500) for (const [k, v] of memo) if (v.until <= now) memo.delete(k);
  return value;
}

/** Fall back on a value when a request fails (except "site is switched off", which the middleware handles). */
export async function safe<T>(p: Promise<T>, fallback: T): Promise<T> {
  try {
    return await p;
  } catch (err) {
    if (err instanceof ApiError && err.status === 402) throw err;
    if (!(err instanceof ApiError && err.status === 404)) console.error('[wepilo]', err instanceof Error ? err.message : err);
    return fallback;
  }
}

export const emptyPage = <T>(): Paginated<T> => ({ data: [], pagination: { page: 1, limit: 0, total: 0, totalPages: 0 } });

/** `lang` is omitted for the default language, so default responses stay identical to the original. */
type L = string | undefined;

export const api = {
  site: (lang: L) => get<Site>('/site', { lang }),
  /** The currency every price is stored in (set in Wepilo). */
  currency: () => get<{ base: string }>('/public/currency').then((r) => r.base),

  trips: (q: { page?: number; limit?: number; search?: string; sort?: string; categoryId?: number; featuredTagId?: number; countryId?: number; regionId?: number; cityId?: number }, lang: L) =>
    get<Paginated<Trip>>('/activities', { ...q, lang }),
  trip: (slug: string, lang: L) =>
    get<{ activity: Trip; redirectTo?: string }>(`/activities/slug/${encodeURIComponent(slug)}`, { lang }),
  departures: (activityId: number | undefined, lang: L, limit = 100) =>
    get<Paginated<Departure>>(
      '/departures',
      { activityId, from: new Date().toISOString().slice(0, 10), limit, lang },
      TTL.departures,
    ),

  categories: (lang: L) => get<{ data: Taxon[] }>('/trip-categories', { lang }).then((r) => r.data),
  featuredTags: (lang: L) =>
    get<{ data: FeaturedTag[] } | FeaturedTag[]>('/featured-tags', { lang }).then((r) => (Array.isArray(r) ? r : r.data)),
  locations: (lang: L) => get<{ data: Taxon[] }>('/locations', { lang }).then((r) => r.data),
  /** Products (Wepilo "extras"): add-ons attached to trips, itinerary days, posts and pages. */
  products: (lang: L) => get<{ data: Product[] }>('/extras', { lang }).then((r) => r.data),

  posts: (q: { page?: number; limit?: number; search?: string }, lang: L) => get<Paginated<Post>>('/blogs/published', { ...q, lang }),
  post: (slug: string, lang: L) => get<{ post: Post; redirectTo?: string }>(`/blogs/slug/${encodeURIComponent(slug)}`, { lang }),

  pages: (lang: L) => get<{ data: InfoPage[] }>('/info-pages/published', { lang }).then((r) => r.data),
  page: (slug: string, lang: L) => get<{ page: InfoPage; redirectTo?: string }>(`/info-pages/slug/${encodeURIComponent(slug)}`, { lang }),

  testimonials: (lang: L) =>
    get<{ data: Testimonial[] } | Testimonial[]>('/testimonials', { lang }).then((r) => (Array.isArray(r) ? r : r.data)),
  reviews: (activityId: number, lang: L) => get<Paginated<Review>>('/reviews', { activityId, limit: 6, lang }),

  /** Counts a trip view for "popular" sorting. Fire and forget. */
  view: (id: number) =>
    fetch(`${BASE}/activities/${id}/view`, { method: 'POST', headers: headers() }).catch(() => undefined),

  /** Emailed straight to the agency. Never cached. */
  enquire: async (body: Record<string, string | number | undefined>) => {
    const res = await fetch(`${BASE}/inquiries`, { method: 'POST', headers: headers(true), body: JSON.stringify(body), cache: 'no-store' });
    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { error?: string; code?: string };
      throw new ApiError(res.status, err.error ?? res.statusText, err.code);
    }
  },
};

/** Post detail may come wrapped; accept both. */
export const unwrapPost = (r: Post | { post?: Post; blog?: Post; data?: Post }): Post =>
  'slug' in r ? r : ((r as { post?: Post }).post ?? (r as { blog?: Post }).blog ?? (r as { data?: Post }).data!);
export const unwrapPage = (r: InfoPage | { page?: InfoPage; data?: InfoPage }): InfoPage =>
  'slug' in r ? r : ((r as { page?: InfoPage }).page ?? (r as { data?: InfoPage }).data!);
