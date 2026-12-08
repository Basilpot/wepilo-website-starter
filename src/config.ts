/**
 * Everything you change per agency that Wepilo does not provide. Name, logo, contact details,
 * menus, homepage, trips and pages all come from Wepilo; the values here are fallbacks.
 * Connection settings (tenant slug, media folder) are in wrangler.jsonc.
 */
export const config = {
  /** Public address of the site, for canonical links, the sitemap and social cards. */
  url: 'https://example.com',
  /** Shown only if Wepilo cannot be reached. */
  name: 'Your Agency',
  /** Used in SEO text when trips span no single country. */
  country: 'Nepal',
  /** ISO 3166 code of the country the office is in. */
  countryCode: 'NP',
  /** Self-hosted homepage video, e.g. { src: '/video/hero.mp4', poster: '/video/hero.jpg' }. A video link set in Wepilo wins. */
  heroVideo: null as { src: string; poster: string } | null,
};
