import type { Slugged } from './types';
import type { HomeItem, Person, Post, Testimonial, Trip } from './types';

const fmt = (lang: string, opts: Intl.DateTimeFormatOptions) => {
  try {
    return new Intl.DateTimeFormat(lang, opts);
  } catch {
    return new Intl.DateTimeFormat('en-GB', opts);
  }
};

export const formatDate = (iso: string | null | undefined, lang = 'en-GB', short = false) =>
  iso
    ? fmt(lang, short ? { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' } : { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso))
    : '';

/** Prices are stored in the agency's currency (GET /public/currency). */
export function formatPrice(amount: number | null | undefined, currency = 'USD') {
  if (amount == null) return null;
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString('en-US')}`;
  }
}

// Route patterns. They match the page addresses Wepilo uses in its navigation.
export const tripUrl = (slug: string) => `/trips/${slug}`;
export const categoryUrl = (handle: string) => `/trips/category/${handle}`;
export const destinationUrl = (handle: string) => `/destinations/${handle}`;
export const postUrl = (slug: string) => `/blog/${slug}`;
export const pageUrl = (slug: string) => `/${slug}`;

/** The original (default-language) slug of a trip, post or page, whichever language it was read in. */
export const baseSlug = (r: Slugged) => r.defaultSlug ?? r.slug;

/** A record's slug in each of `languages`: its translated slug, else the original. */
export function slugsOf(r: Slugged, languages: { default: string; available: string[] }): Record<string, string> {
  const base = baseSlug(r);
  return Object.fromEntries(
    languages.available.map((l) => [l, l === languages.default ? base : r.slugs?.[l] || r.translations?.[l]?.slug || base]),
  );
}

/** The page's path in each language, for hreflang and the language switcher (Astro.locals.paths). */
export const pathsOf = (r: Slugged, languages: { default: string; available: string[] }, url: (slug: string) => string) =>
  Object.fromEntries(Object.entries(slugsOf(r, languages)).map(([l, s]) => [l, url(s)]));

/** Adds the language prefix to an internal path; leaves external links alone. */
export const localize = (prefix: string, href: string | null | undefined) => {
  if (!href) return '#';
  if (!prefix || !href.startsWith('/') || href.startsWith('//')) return href;
  return href === '/' ? prefix : prefix + href;
};

export const stripHtml = (html: string | null | undefined) =>
  (html ?? '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

export const excerpt = (html: string | null | undefined, max = 160) => {
  const s = stripHtml(html);
  return s.length > max ? s.slice(0, max).replace(/\s+\S*$/, '') + '…' : s;
};

export function readingTime(html: string | null | undefined, t: (s: string, v?: Record<string, number>) => string = (s, v) => s.replace('{n}', String(v?.n))) {
  const words = stripHtml(html).split(' ').filter(Boolean).length;
  return words ? t('{n} min read', { n: Math.max(1, Math.round(words / 230)) }) : null;
}

export const capitalize = (s: string | null | undefined) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '');

export const tripImage = (t: Pick<Trip, 'images' | 'tripSeo'>) => t.images?.[0] ?? t.tripSeo?.featuredMedia ?? null;

export const postImage = (p: Post) => p.featuredImage ?? p.coverImage ?? p.image ?? null;

export const postSummary = (p: Post) => p.excerpt || p.metaDescription || excerpt(p.content, 180);

export const personName = (p: Person | string | null | undefined) =>
  !p ? null : typeof p === 'string' ? p : (p.name ?? p.username ?? null);

export const itemLabel = (i: HomeItem) => i.title ?? i.name ?? '';
export const itemAuthor = (i: HomeItem | Testimonial) =>
  typeof i.author === 'string' ? i.author : ((i.author as { name?: string } | null)?.name ?? (i as Testimonial).name ?? null);
export const itemText = (i: HomeItem | Testimonial) =>
  (i as HomeItem).quote ?? i.content ?? (i as HomeItem).text ?? (i as Testimonial).text ?? null;

/** Number of whole days between two YYYY-MM-DD dates, inclusive. */
export const dayCount = (start: string, end: string) =>
  Math.round((Date.parse(end) - Date.parse(start)) / 86_400_000) + 1;

/** Non-empty HTML (the editor can leave "<p></p>"). */
export const hasHtml = (html: string | null | undefined) => !!html && stripHtml(html).length > 0;

/** A wa.me chat link from Wepilo's WhatsApp setting (a number or a wa.me link), else the company phone. */
export function whatsappUrl(site: { social?: { whatsapp?: string | null } | null; company?: { phone?: string | null } | null } | null | undefined) {
  const n = (site?.social?.whatsapp ?? site?.company?.phone ?? '').replace(/^https?:\/\/(wa\.me|api\.whatsapp\.com)\/?/, '').replace(/\D/g, '');
  return n.length >= 8 ? `https://wa.me/${n}` : null;
}

/**
 * A YouTube or Vimeo link as a silent, looping, chrome-free background embed, or null when
 * the link is neither. YouTube uses the no-cookie domain and its JS API (for pause/play).
 */
export function backgroundVideo(link: string | null | undefined): { src: string; provider: 'youtube' | 'vimeo' } | null {
  if (!link) return null;
  const yt = link.match(/(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/i);
  if (yt) {
    const id = yt[1];
    return {
      provider: 'youtube',
      src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&mute=1&loop=1&playlist=${id}&controls=0&playsinline=1&rel=0&modestbranding=1&disablekb=1&iv_load_policy=3&enablejsapi=1`,
    };
  }
  const vm = link.match(/vimeo\.com\/(?:video\/)?(\d+)(?:\/([\da-f]+))?/i);
  if (vm) {
    const hash = vm[2] ? `&h=${vm[2]}` : '';
    return { provider: 'vimeo', src: `https://player.vimeo.com/video/${vm[1]}?background=1&autoplay=1&muted=1&loop=1&dnt=1${hash}` };
  }
  return null;
}
