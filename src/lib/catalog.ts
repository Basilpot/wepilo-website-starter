import { api, emptyPage, safe } from './api';
import type { Taxon, Trip } from './types';

export type Counted = Taxon & { trips: number };

/**
 * Places and trip styles with how many published trips each has, for the header menus,
 * the search bar and the homepage. Memoised by the API layer, so calling it from
 * several components in one render costs one set of requests.
 */
export async function catalog(lang: string | undefined) {
  const [places, styles, page] = await Promise.all([
    safe(api.locations(lang), [] as Taxon[]),
    safe(api.categories(lang), [] as Taxon[]),
    safe(api.trips({ limit: 50, sort: 'popular' }, lang), emptyPage<Trip>()),
  ]);
  const trips = page.data;
  const inPlace = (p: Taxon) => trips.filter((t) => [t.country?.id, t.region?.id, t.city?.id].includes(p.id)).length;
  const inStyle = (c: Taxon) => trips.filter((t) => t.tripCategory?.id === c.id).length;
  const byTrips = (a: Counted, b: Counted) => b.trips - a.trips || a.name.localeCompare(b.name);

  const allPlaces = places.map((p) => ({ ...p, trips: inPlace(p) }));
  const countries = allPlaces.filter((p) => p.type === 'COUNTRY' && p.trips > 0);
  return {
    trips,
    /** Regions and cities that have trips, busiest first. A lone country is implied, not listed. */
    places: allPlaces.filter((p) => p.type !== 'COUNTRY' && p.trips > 0).sort(byTrips),
    /** The country name when every trip is in one country (for "Anywhere in Nepal"). */
    country: countries.length === 1 ? countries[0].name : null,
    styles: styles.map((c) => ({ ...c, trips: inStyle(c) })).filter((c) => c.trips > 0).sort(byTrips),
  };
}
