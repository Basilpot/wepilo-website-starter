// Shapes returned by the Wepilo public website API (https://api.wepilo.app/api/v1).
// Fields are optional/nullable where the agency may leave them empty.

export interface Paginated<T> {
  data: T[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

export interface NavLink {
  label: string;
  href: string;
  children?: NavLink[];
}

type Translations = Record<string, Record<string, string | undefined>>;

/** The promotional popup set in Wepilo (Website › Links and details). */
export interface SitePopup {
  enabled: boolean;
  image?: string | null;
  eyebrow?: string | null;
  title?: string | null;
  text?: string | null;
  buttons: { label: string; href: string; translations?: Translations }[];
  note?: string | null;
  delaySeconds: number;
  showAgainAfterDays: number;
  pages: 'ALL' | 'HOMEPAGE';
  translations?: Translations;
}

export interface Site {
  company: {
    name: string;
    logo: string | null;
    description: string | null;
    phone: string | null;
    address: string | null;
    website: string | null;
    email: string | null;
  };
  languages: { default: string; available: string[] };
  seo: { siteTitle: string | null; description: string | null; ogImage: string | null };
  social: Record<string, string>;
  announcement: { enabled: boolean; text: string; href?: string | null; translations?: Translations } | null;
  popup?: SitePopup | null;
  /** Homepage call-to-action banner; empty fields keep the site's own wording. */
  cta?: {
    enabled: boolean;
    eyebrow?: string;
    title?: string;
    text?: string;
    image?: string | null;
    buttons?: { label: string; href: string; translations?: Translations }[];
    translations?: Translations;
  } | null;
  navigation: { header: NavLink[]; footer: { title: string; items: NavLink[] }[] };
  homepage: HomeSection[];
}

/** A homepage list item. Field names vary by section, so every one is optional. */
export interface HomeItem {
  id?: number | string;
  title?: string | null;
  name?: string | null;
  url?: string | null;
  href?: string | null;
  handle?: string | null;
  slug?: string | null;
  image?: string | null;
  price?: number | null;
  duration?: string | null;
  excerpt?: string | null;
  text?: string | null;
  content?: string | null;
  quote?: string | null;
  author?: string | { name?: string | null } | null;
  rating?: number | null;
  [key: string]: unknown;
}

export interface HomeSection {
  id: string;
  enabled?: boolean;
  type: 'HERO' | 'FEATURED_TRIPS' | 'DESTINATIONS' | 'CATEGORIES' | 'TESTIMONIALS' | 'LATEST_POSTS' | 'CUSTOM_TEXT' | string;
  title?: string | null;
  subtitle?: string | null;
  image?: string | null;
  ctaLabel?: string | null;
  ctaHref?: string | null;
  content?: string | null;
  body?: string | null;
  text?: string | null;
  limit?: number | null;
  /** HERO: a YouTube or Vimeo link for a silent background video. */
  videoUrl?: string | null;
  /** FAQS: the saved questions it shows. */
  faqIds?: string[] | null;
  data?: HomeItem[];
  /** TAG_TRIPS: the tag whose trips the row lists. */
  tag?: { id: number; name: string; slug: string; description?: string | null } | null;
}

/** A curated grouping such as "Best sellers"; showOnHomepage gives it a row of trips there. */
export interface FeaturedTag {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  showOnHomepage?: boolean;
  order?: number;
}

export interface Taxon {
  id: number;
  handle: string;
  name: string;
  image?: string | null;
  type?: 'COUNTRY' | 'REGION' | 'CITY';
  description?: string | null;
  parentId?: number | null;
  updatedAt?: string;
}

export interface ItineraryDay {
  day: number;
  title?: string;
  description?: string;
  duration?: string;
  distance?: string;
  ascent?: string;
  descent?: string;
  meals?: string;
  accommodations?: string;
  /** URLs, or { image, title, description } from the dashboard. */
  dayFeaturedImages?: (string | { image?: string; title?: string; description?: string })[];
  /** Products that are part of the day's plan (the lodge, the jeep), included in the price. */
  productIds?: number[];
  /** Products offered as optional extras on the day. */
  addonIds?: number[];
}

export interface Itinerary {
  name?: string;
  description?: string;
  isDefault?: boolean;
  days: ItineraryDay[];
}

export interface FaqGroup {
  title?: string;
  items: { q: string; a: string }[];
}

export interface TripSeo {
  metaTitle: string | null;
  metaDescription: string | null;
  metaKeywords?: string | null;
  metaRobots?: string | null;
  canonicalUrl: string | null;
  featuredMedia: string | null;
  schema: unknown;
}

/**
 * A record's web address in every language. In the default language the API sends the raw
 * `translations` map; in another it sends `defaultSlug` and `slugs` (see slugsOf in format.ts).
 */
export interface Slugged {
  slug: string;
  defaultSlug?: string;
  slugs?: Record<string, string>;
  translations?: Record<string, { slug?: string } | undefined> | null;
}

export interface Trip extends Slugged {
  id: number;
  title: string;
  slug: string;
  layout: 'ITINERARY' | 'PAGE';
  overview: string | null;
  content: string | null;
  highlights: string | null;
  inclusions: string | null;
  exclusions: string | null;
  itinerary: Itinerary[] | null;
  additionalInfo: { title?: string; content?: string; description?: string }[] | null;
  faq: FaqGroup[] | null;
  whatToBring: string | string[] | null;
  price: number | null;
  maxPrice: number | null;
  /** PERCENTAGE takes that much off; FLAT sets a fixed price per person, from groupSize travellers up. */
  groupDiscount: { groupSize: number; discount: number; discountType: 'PERCENTAGE' | 'FLAT' }[] | null;
  showGroupDiscount: boolean;
  duration: string | null;
  groupSize: string | number | null;
  maximumAltitude: string | number | null;
  altitudeChart: { id?: string | number; location: string; altitude: number }[] | null;
  transportation: string | null;
  meals: string | null;
  bestSeason: string | null;
  meetingPoint: string | null;
  dropOffPoint: string | null;
  videoUrl: string | null;
  mapDescription?: string | null;
  images: string[] | null;
  accommodations: string[] | null;
  languages: string[] | null;
  popularityScore?: number | null;
  views?: number | null;
  createdAt?: string;
  difficultyLevel: string | null;
  averageRating: number | null;
  publishedAt: string | null;
  updatedAt: string;
  tripCategory: Taxon | null;
  country: Taxon | null;
  region: Taxon | null;
  city: Taxon | null;
  tripSeo: TripSeo | null;
  featuredTags?: { id: number; name: string; handle?: string }[];
  /** Products offered with the trip. */
  extras?: { extra: Product }[];
}

export interface Departure {
  id: number;
  activityId: number;
  startDate: string;
  endDate: string;
  capacity: number;
  availableSpots: number;
  price: number | null;
  status: 'OPEN' | 'FULL' | 'DELAYED';
}

export interface Person {
  name?: string | null;
  username?: string | null;
  image?: string | null;
  photo?: string | null;
}

/** A product (Wepilo "extra"): a paid add-on such as a porter or a hotel upgrade. */
export interface Product {
  id: number;
  type: 'ADDON' | 'ACCOMMODATION' | 'MEAL' | 'TRANSPORT' | 'ACTIVITY' | 'OTHER';
  name: string;
  description: string | null;
  price: number | null;
  images: string[] | null;
}

export interface Post extends Slugged {
  /** Products attached to the post. */
  productIds?: number[] | null;
  id: number;
  title: string;
  slug: string;
  type?: 'BLOG' | 'TRAVEL_GUIDE';
  excerpt?: string | null;
  metaDescription?: string | null;
  content?: string | null;
  featuredImage?: string | null;
  image?: string | null;
  coverImage?: string | null;
  tags?: string[] | null;
  publishedAt: string | null;
  updatedAt: string;
  blogCategory?: { id: number; name: string; handle?: string } | null;
  author?: Person | null;
  writer?: Person | string | null;
}

export interface InfoPage extends Slugged {
  /** Products attached to the page. */
  productIds?: number[] | null;
  id: number;
  title: string;
  slug: string;
  content?: string | null;
  body?: string | null;
  coverImage?: string | null;
  metaTitle?: string | null;
  metaDescription?: string | null;
  publishedAt: string | null;
  updatedAt: string;
  category?: { id: number; name: string } | null;
}

export interface Testimonial {
  id: number;
  name?: string | null;
  author?: string | null;
  title?: string | null;
  content?: string | null;
  text?: string | null;
  quote?: string | null;
  image?: string | null;
  rating?: number | null;
  country?: string | null;
}

export interface Review {
  id: number;
  rating: number;
  title?: string | null;
  text?: string | null;
  images?: string[];
  author?: Person | string | null;
  createdAt?: string;
}
