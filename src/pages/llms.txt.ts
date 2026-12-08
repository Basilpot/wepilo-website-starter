import type { APIRoute } from 'astro';
import { catalog } from '../lib/catalog';
import { destinationUrl, excerpt, formatPrice, stripHtml, tripUrl } from '../lib/format';
import { homeSeo } from '../lib/seo';

/**
 * /llms.txt (llmstxt.org): the agency in plain Markdown for AI answer engines, with
 * every trip, its price and length, the places and the homepage FAQs, all from Wepilo.
 */
export const GET: APIRoute = async ({ locals, site: origin, url }) => {
  const { site, currency, apiLang, lang } = locals;
  const { trips, places, country } = await catalog(apiLang);
  const seo = homeSeo({ site, trips, places, country, currency, origin: origin ?? url, lang });
  const abs = (p: string) => new URL(p, origin ?? url).href;
  const c = site?.company;

  const faqs = (site?.homepage ?? [])
    .filter((s) => s.type === 'FAQS' && s.enabled !== false)
    .flatMap((s) => (s.data ?? []) as unknown as { question: string; answer: string }[]);

  const lines = [
    `# ${seo.brand}`,
    '',
    `> ${seo.description}`,
    '',
    `${seo.brand} is a travel agency based in ${seo.where}. It runs trips and tours. Travellers send an enquiry or a WhatsApp message and a person replies with availability and the full price; there is no online booking or payment.`,
    '',
    '## Contact',
    '',
    `- Website: ${abs('/')}`,
    `- Enquiry form: ${abs('/contact')}`,
    c?.email && `- Email: ${c.email}`,
    c?.phone && `- Phone / WhatsApp: ${c.phone}`,
    c?.address && `- Office: ${c.address}`,
    '',
    '## Trips',
    '',
    // Trips with nothing to say (no price, no description) are left out.
    ...trips.filter((t) => t.price != null || t.overview).map((t) => {
      const facts = [t.duration, t.difficultyLevel && `${t.difficultyLevel.toLowerCase()} difficulty`, t.price != null && `from ${formatPrice(t.price, currency)} per person`].filter(Boolean).join(', ');
      const about = excerpt(t.tripSeo?.metaDescription || t.overview, 220);
      return `- [${t.title}](${abs(tripUrl(t.slug))}): ${facts}.${about ? ` ${about}` : ''}`;
    }),
    '',
    '## Destinations',
    '',
    ...places.map((p) => `- [${p.name}](${abs(destinationUrl(p.handle))}): ${p.trips} ${p.trips === 1 ? 'trip' : 'trips'}`),
    ...(faqs.length ? ['', '## Frequently asked questions', '', ...faqs.flatMap((f) => [`### ${f.question}`, '', stripHtml(f.answer), ''])] : []),
    '',
    '## More',
    '',
    `- [All trips](${abs('/trips')})`,
    `- [Journal: trip planning and travel guides](${abs('/blog')})`,
    `- [About us](${abs('/about')})`,
    `- [Sitemap](${abs('/sitemap.xml')})`,
    '',
  ].filter((l): l is string => typeof l === "string");

  return new Response(lines.join('\n'), {
    headers: { 'content-type': 'text/markdown; charset=utf-8', 'cache-control': 'public, max-age=3600' },
  });
};
