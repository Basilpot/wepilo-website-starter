import { config } from '../config';
import { excerpt, formatPrice, tripUrl } from './format';
import { translator } from './i18n';
import type { Site, Trip } from './types';
import type { Counted } from './catalog';

/**
 * What the homepage says about the agency to search engines and AI answer engines.
 * Wepilo's SEO fields win; anything left empty is written from the catalogue, so the
 * page is described well even before the dashboard is filled in.
 */
type Input = { site: Site | null | undefined; trips: Trip[]; places: Counted[]; country: string | null; currency: string; origin: URL; lang: string };

const list = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);
// "14 days" → P14D (schema.org wants ISO 8601 durations).
const iso = (d: string | null) => { const n = d?.match(/(\d+)\s*(day|night|hour)/i); return n ? (n[2].toLowerCase() === 'hour' ? `PT${n[1]}H` : `P${n[1]}D`) : null; };
const fit = (s: string, max = 158) => (s.length > max ? excerpt(s, max - 1) : s);

export function homeSeo({ site, trips, places, country, currency, origin, lang }: Input) {
  const t = translator(lang);
  const brand = site?.company.name ?? config.name;
  const where = country ?? config.country;
  const top = places.slice(0, 4).map((p) => p.name);
  const cheapest = trips.reduce((m, t) => (t.price != null && t.price < m ? t.price : m), Infinity);
  const from = Number.isFinite(cheapest) ? formatPrice(cheapest, currency) : null;

  const title = site?.seo.siteTitle?.trim() || t('{brand}: Trips and Tours in {where}', { brand, where });
  const description = fit(
    site?.seo.description?.trim() ||
      site?.company.description?.trim() ||
      [
        t('Trips and tours in {where}', { where }) + (top.length ? `: ${list(top)}` : '') + '.',
        from ? t('Trips from {price} per person.', { price: from }) : '',
        t('Ask us and we reply within a day.'),
      ].filter(Boolean).join(' '),
  );

  const url = (p: string) => new URL(p, origin).href;
  const home = url(lang === site?.languages.default || !site ? '/' : `/${lang}`);
  const org = `${url('/')}#agency`;
  const social = Object.values(site?.social ?? {}).filter((s) => /^https?:\/\//.test(s));

  const agency = {
    '@type': 'TravelAgency',
    '@id': org,
    name: brand,
    url: url('/'),
    description,
    ...(site?.company.logo && { logo: site.company.logo }),
    image: site?.seo.ogImage ?? trips.find((t) => t.images?.length)?.images?.[0],
    ...(site?.company.email && { email: site.company.email }),
    ...(site?.company.phone && { telephone: site.company.phone }),
    ...(site?.company.address && { address: { '@type': 'PostalAddress', streetAddress: site.company.address, addressCountry: config.countryCode } }),
    areaServed: { '@type': 'Country', name: where },
    knowsAbout: [`Tours in ${where}`, ...top],
    ...(from && { priceRange: `From ${from}` }),
    ...(site?.company.phone && {
      contactPoint: { '@type': 'ContactPoint', contactType: 'customer service', telephone: site.company.phone, ...(site.company.email && { email: site.company.email }), availableLanguage: site.languages.available },
    }),
    ...(social.length && { sameAs: social }),
  };

  const website = {
    '@type': 'WebSite',
    '@id': `${url('/')}#website`,
    url: url('/'),
    name: brand,
    inLanguage: site?.languages.available ?? [lang],
    publisher: { '@id': org },
    potentialAction: { '@type': 'SearchAction', target: { '@type': 'EntryPoint', urlTemplate: `${url('/trips')}?q={search_term_string}` }, 'query-input': 'required name=search_term_string' },
  };

  const page = {
    '@type': 'WebPage',
    '@id': `${home}#webpage`,
    url: home,
    name: title,
    description,
    inLanguage: lang,
    isPartOf: { '@id': `${url('/')}#website` },
    about: { '@id': org },
    mainEntity: { '@id': `${home}#trips` },
  };

  // Trips with a price or a description (empty test trips say nothing useful).
  const listed = trips.filter((t) => t.price != null || t.overview);
  // The trips, best sellers first: what an answer engine quotes for "tours in <country>".
  const itemList = {
    '@type': 'ItemList',
    '@id': `${home}#trips`,
    name: t('Tours in {where}', { where }),
    numberOfItems: Math.min(listed.length, 20),
    itemListElement: listed.slice(0, 20).map((t, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      item: {
        '@type': 'TouristTrip',
        name: t.title,
        url: url(tripUrl(t.slug)),
        ...(t.images?.[0] && { image: t.images[0] }),
        description: excerpt(t.tripSeo?.metaDescription || t.overview, 200),
        ...(iso(t.duration) && { duration: iso(t.duration) }),
        provider: { '@id': org },
        ...(t.price != null && { offers: { '@type': 'Offer', price: t.price, priceCurrency: currency, availability: 'https://schema.org/InStock', url: url(tripUrl(t.slug)) } }),
      },
    })),
  };

  return {
    title,
    description,
    graph: { '@context': 'https://schema.org', '@graph': [agency, website, page, itemList] },
    from,
    top,
    where,
    brand,
  };
}
