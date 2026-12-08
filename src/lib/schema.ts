import { jsonLd } from './html';
import { stripHtml } from './format';
import type { Departure, Trip } from './types';

/** JSON-LD for a trip: the agency's own tripSeo.schema if written, otherwise TouristTrip (+ FAQPage). */
export function tripSchema(trip: Trip, url: string, departures: Departure[], days: { day: number; title?: string; description?: string }[], currency = 'USD') {
  const own = jsonLd(trip.tripSeo?.schema);
  if (own) return [own];

  const offers = departures.length
    ? departures
        .filter((d) => (d.price ?? trip.price) != null)
        .map((d) => ({
          '@type': 'Offer',
          price: d.price ?? trip.price,
          priceCurrency: currency,
          availability: d.status === 'FULL' || d.availableSpots <= 0 ? 'https://schema.org/SoldOut' : 'https://schema.org/InStock',
          availabilityStarts: d.startDate,
          availabilityEnds: d.endDate,
          url,
        }))
    : trip.price != null
      ? [{ '@type': 'Offer', price: trip.price, priceCurrency: currency, url }]
      : [];

  const description = trip.tripSeo?.metaDescription ?? (stripHtml(trip.overview) || undefined);
  const out = [
    jsonLd({
      '@context': 'https://schema.org',
      '@type': 'TouristTrip',
      name: trip.title,
      description,
      url,
      image: trip.images?.length ? trip.images : undefined,
      touristType: trip.tripCategory?.name,
      itinerary: days.length
        ? {
            '@type': 'ItemList',
            itemListElement: days.map((d, i) => ({
              '@type': 'ListItem',
              position: i + 1,
              item: { '@type': 'TouristAttraction', name: d.title || `Day ${d.day}`, description: stripHtml(d.description) || undefined },
            })),
          }
        : undefined,
      offers: offers.length ? offers : undefined,
    }),
  ];

  const faqs = (trip.faq ?? []).flatMap((g) => g.items ?? []).filter((f) => f.q && f.a);
  if (faqs.length) {
    out.push(
      jsonLd({
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: stripHtml(f.a) } })),
      }),
    );
  }
  return out;
}
