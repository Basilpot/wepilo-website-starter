import { api, emptyPage, safe } from './api';
import type { Facet, FacetItem, FacetOption } from './facets';
import { stripHtml } from './format';
import { translator, type T } from './i18n';
import type { FeaturedTag, Taxon, Trip } from './types';

/**
 * Everything the trips explore page filters on, from Wepilo. The API filters one place,
 * one category or one tag at a time, so the page loads every published trip and filters
 * here (src/lib/facets.ts). Fine for an agency's catalogue of tens or a few hundred trips.
 */

const LEVELS = [
  ['EASY', 'Easy'],
  ['MODERATE', 'Moderate'],
  ['HARD', 'Hard'],
  ['EXTREME', 'Extreme'],
] as const;

const LENGTHS = [
  ['1-3', '1–3 days', 1, 3],
  ['4-7', '4–7 days', 4, 7],
  ['8-14', '8–14 days', 8, 14],
  ['15+', '15 days or more', 15, Infinity],
] as const;

/** "14 days" → 14. Wepilo stores duration as text. */
export const days = (t: Pick<Trip, 'duration'>) => {
  const m = String(t.duration ?? '').match(/\d+/);
  return m ? Number(m[0]) : null;
};

async function allTrips(lang: string | undefined) {
  const first = await safe(api.trips({ limit: 100, page: 1 }, lang), emptyPage<Trip>());
  const rest = await Promise.all(
    Array.from({ length: Math.max(0, first.pagination.totalPages - 1) }, (_, i) => safe(api.trips({ limit: 100, page: i + 2 }, lang), emptyPage<Trip>())),
  );
  return [first, ...rest].flatMap((p) => p.data);
}

export async function loadExplore(lang: string | undefined) {
  const t = translator(lang);
  const [trips, places, categories, tags] = await Promise.all([
    allTrips(lang),
    safe(api.locations(lang), [] as Taxon[]),
    safe(api.categories(lang), [] as Taxon[]),
    safe(api.featuredTags(lang), [] as FeaturedTag[]),
  ]);

  // Tag membership isn't on the trip list, so ask once per tag.
  const sortedTags = [...tags].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const members = await Promise.all(
    sortedTags.map((tag) => safe(api.trips({ featuredTagId: tag.id, limit: 100 }, lang), emptyPage<Trip>()).then((r) => new Set(r.data.map((t) => t.id)))),
  );
  const tagsOf = (t: Trip) => sortedTags.filter((_, i) => members[i].has(t.id));

  const placeIds = (t: Trip) => [t.country?.id, t.region?.id, t.city?.id].filter(Boolean) as number[];
  const used = (p: Taxon) => trips.some((t) => placeIds(t).includes(p.id));
  const countries = places.filter((p) => p.type === 'COUNTRY' && used(p));
  const group = { COUNTRY: t('Countries'), REGION: t('Regions'), CITY: t('Cities') } as const;
  const placeOptions: FacetOption[] = (['COUNTRY', 'REGION', 'CITY'] as const)
    // A lone country adds nothing as a filter.
    .filter((type) => type !== 'COUNTRY' || countries.length > 1)
    .flatMap((type) => places.filter((p) => p.type === type && used(p)).map((p) => ({ value: p.handle, label: p.name, group: group[type] })));

  const prices = trips.map((t) => t.price).filter((p): p is number => typeof p === 'number' && p > 0);
  const languages = [...new Set(trips.flatMap((t) => t.languages ?? []))].sort();
  const present = <T extends readonly [string, ...unknown[]]>(list: readonly T[], has: (key: string) => boolean) => list.filter(([k]) => has(k));

  const facets = ([
    { kind: 'multi', key: 'where', label: t('Destination'), options: placeOptions, visible: 8 },
    {
      kind: 'multi',
      key: 'category',
      label: t('Trip style'),
      options: categories.filter((c) => trips.some((t) => t.tripCategory?.id === c.id)).map((c) => ({ value: c.handle, label: c.name })),
    },
    {
      kind: 'multi',
      key: 'days',
      label: t('Duration'),
      options: present(LENGTHS, (k) => trips.some((x) => lengthOf(x) === k)).map(([value, label]) => ({ value, label: t(label) })),
    },
    {
      kind: 'multi',
      key: 'level',
      label: t('Difficulty'),
      options: present(LEVELS, (k) => trips.some((x) => x.difficultyLevel === k)).map(([value, label]) => ({ value: value.toLowerCase(), label: t(label) })),
    },
    { kind: 'range', key: 'price', label: t('Price'), min: prices.length ? Math.min(...prices) : 0, max: prices.length ? Math.max(...prices) : 0, prefix: '$' },
    { kind: 'multi', key: 'tag', label: t('Themes'), options: sortedTags.filter((_, i) => members[i].size).map((x) => ({ value: x.slug, label: x.name })), visible: 8 },
    { kind: 'multi', key: 'language', label: t('Language'), options: languages.map((l) => ({ value: l.toLowerCase(), label: l })) },
  ] as Facet[]).filter((f) => (f.kind === 'multi' ? f.options.length > 0 : f.max > 0));

  const placeHandle = new Map(places.map((p) => [p.id, p.handle]));
  const index = (t: Trip): FacetItem => ({
    values: {
      where: placeIds(t).map((id) => placeHandle.get(id)!).filter(Boolean),
      category: t.tripCategory ? [t.tripCategory.handle] : [],
      days: lengthOf(t) ? [lengthOf(t)!] : [],
      level: t.difficultyLevel ? [t.difficultyLevel.toLowerCase()] : [],
      tag: tagsOf(t).map((x) => x.slug),
      language: (t.languages ?? []).map((l) => l.toLowerCase()),
    },
    numbers: { price: t.price ?? null },
  });

  return { trips, facets, index, tagsOf };
}

function lengthOf(t: Trip) {
  const d = days(t);
  return d === null ? null : (LENGTHS.find(([, , lo, hi]) => d >= lo && d <= hi)?.[0] ?? null);
}

export const SORTS = [
  ['popular', 'Most popular'],
  ['newest', 'Newest'],
  ['price_asc', 'Price: low to high'],
  ['price_desc', 'Price: high to low'],
  ['days_asc', 'Shortest first'],
] as const;

/** The sort choices in the page's language. */
export const sortOptions = (t: T) => SORTS.map(([value, label]) => ({ value, label: t(label) }));

export function sortTrips(trips: Trip[], sort: string) {
  const price = (t: Trip) => t.price ?? Infinity;
  const by: Record<string, (a: Trip, b: Trip) => number> = {
    popular: (a, b) => (num(b.popularityScore) - num(a.popularityScore)) || (num(b.views) - num(a.views)),
    newest: (a, b) => String(b.createdAt ?? '').localeCompare(String(a.createdAt ?? '')) || b.id - a.id,
    price_asc: (a, b) => price(a) - price(b),
    price_desc: (a, b) => (b.price ?? -1) - (a.price ?? -1),
    days_asc: (a, b) => (days(a) ?? Infinity) - (days(b) ?? Infinity),
  };
  return [...trips].sort(by[sort] ?? by.popular);
}
const num = (v: unknown) => (typeof v === 'number' ? v : 0);

/** Words in the title, places, style and overview. */
export function searchTrips(trips: Trip[], q: string) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return trips;
  return trips.filter((t) => {
    const text = [t.title, t.country?.name, t.region?.name, t.city?.name, t.tripCategory?.name, stripHtml(t.overview ?? '')].join(' ').toLowerCase();
    return words.every((w) => text.includes(w));
  });
}
