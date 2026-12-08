/**
 * Faceted filtering for any listing page, with no framework or data-source knowledge.
 * The same functions run on the server (to filter the results) and in the browser
 * (to show live counts in the filter popovers and the "Show N results" button).
 *
 * - A **multi** facet is a list of checkboxes: OR within the facet, AND across facets.
 *   URL: `?style=trekking,wildlife-safari`.
 * - A **range** facet is a min/max pair over a number. URL: `?price_min=300&price_max=1500`.
 */

export type FacetOption = { value: string; label: string; group?: string };

export type MultiFacet = {
  kind: 'multi';
  key: string;
  label: string;
  options: FacetOption[];
  /** Show this many options, then a "Show more" link. */
  visible?: number;
};

export type RangeFacet = {
  kind: 'range';
  key: string;
  label: string;
  /** Lowest and highest values in the data, used as placeholders. */
  min: number;
  max: number;
  /** Shown inside the inputs, e.g. "$". */
  prefix?: string;
};

export type Facet = MultiFacet | RangeFacet;

/** What one listing item offers to the filters. */
export type FacetItem = {
  /** For multi facets: the option values this item has, by facet key. */
  values: Record<string, string[]>;
  /** For range facets: the item's number, by facet key (null = unknown, filtered out once the range is set). */
  numbers: Record<string, number | null>;
};

/** Chosen values by facet key. A range is stored as [min, max]; either may be ''. */
export type FacetState = Record<string, string[]>;

const minKey = (k: string) => `${k}_min`;
const maxKey = (k: string) => `${k}_max`;
const num = (s: string | undefined) => (s && s.trim() !== '' && Number.isFinite(Number(s)) ? Number(s) : null);

/** Reads the state from a URL, ignoring values the facets don't offer. */
export function readState(params: URLSearchParams, facets: Facet[]): FacetState {
  const state: FacetState = {};
  for (const f of facets) {
    if (f.kind === 'multi') {
      const known = new Set(f.options.map((o) => o.value));
      const picked = params.getAll(f.key).flatMap((v) => v.split(',')).filter((v) => known.has(v));
      if (picked.length) state[f.key] = [...new Set(picked)];
    } else {
      const lo = num(params.get(minKey(f.key)) ?? undefined);
      const hi = num(params.get(maxKey(f.key)) ?? undefined);
      if (lo !== null || hi !== null) state[f.key] = [lo === null ? '' : String(lo), hi === null ? '' : String(hi)];
    }
  }
  return state;
}

/** The URL fields for a state: one per multi facet, two per range. Empty ones are left out. */
export function toFields(facets: Facet[], state: FacetState): [string, string][] {
  const out: [string, string][] = [];
  for (const f of facets) {
    const v = state[f.key] ?? [];
    if (f.kind === 'multi') {
      if (v.length) out.push([f.key, v.join(',')]);
    } else {
      if (v[0]) out.push([minKey(f.key), v[0]]);
      if (v[1]) out.push([maxKey(f.key), v[1]]);
    }
  }
  return out;
}

export const isActive = (f: Facet, state: FacetState) => (state[f.key] ?? []).some((v) => v !== '');

/** How many facets have a choice, for the "Filters · 2" button. */
export const activeCount = (facets: Facet[], state: FacetState) => facets.filter((f) => isActive(f, state)).length;

function matchesFacet(item: FacetItem, f: Facet, state: FacetState) {
  const v = state[f.key] ?? [];
  if (f.kind === 'multi') {
    if (!v.length) return true;
    const has = item.values[f.key] ?? [];
    return v.some((x) => has.includes(x));
  }
  const lo = num(v[0]);
  const hi = num(v[1]);
  if (lo === null && hi === null) return true;
  const n = item.numbers[f.key];
  if (n === null || n === undefined) return false;
  return (lo === null || n >= lo) && (hi === null || n <= hi);
}

/** Whether an item passes every facet (or every facet but `skip`, for option counts). */
export const matches = (item: FacetItem, facets: Facet[], state: FacetState, skip?: string) =>
  facets.every((f) => f.key === skip || matchesFacet(item, f, state));

export const countMatches = (items: FacetItem[], facets: Facet[], state: FacetState) => items.filter((i) => matches(i, facets, state)).length;

/** For each option of a multi facet: how many items would show if it were ticked, given the other facets. */
export function optionCounts(items: FacetItem[], facets: Facet[], state: FacetState, key: string): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const i of items) {
    if (!matches(i, facets, state, key)) continue;
    for (const v of i.values[key] ?? []) counts[v] = (counts[v] ?? 0) + 1;
  }
  return counts;
}

/** Labels of everything chosen, for "14 results: Trekking, Annapurna". */
export function activeLabels(facets: Facet[], state: FacetState, money: (n: number) => string = String, t: (s: string, v?: Record<string, string>) => string = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v?.[k] ?? '')): string[] {
  return facets.flatMap((f) => {
    const v = state[f.key] ?? [];
    if (f.kind === 'multi') return v.map((x) => f.options.find((o) => o.value === x)?.label ?? x);
    const lo = num(v[0]);
    const hi = num(v[1]);
    if (lo === null && hi === null) return [];
    if (lo !== null && hi !== null) return [`${money(lo)}–${money(hi)}`];
    return [lo !== null ? t('From {price}', { price: money(lo) }) : t('Up to {price}', { price: money(hi!) })];
  });
}
