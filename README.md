# Wepilo starter: travel agency website

Astro (SSR) on Cloudflare Workers, styled with Tailwind. Every trip, price, photo, date and page comes from the
**Wepilo** website API; nothing is hard-coded. Wepilo takes no bookings or payments: enquiries are emailed to the agency.

## Make it yours

1. `wrangler.jsonc`: `name`, `WEPILO_TENANT_SLUG` (required), `WEPILO_MEDIA_ID` and `routes`.
2. `src/config.ts`: domain, country, fallback name, optional homepage video.
3. `public/favicon.svg` and the colours and fonts in `src/styles/global.css`.

Icons are [Pikaicons](https://pikaicons.com): check your licence covers whoever you hand this code to.

## Setup

```sh
pnpm install
cp .dev.vars.example .dev.vars   # optional: add WEPILO_API_KEY
astro dev --background           # http://localhost:4321
```

| Variable             | Where                 | Purpose                                                                 |
| -------------------- | --------------------- | ----------------------------------------------------------------------- |
| `WEPILO_API_URL`     | `wrangler.jsonc` vars | `https://api.wepilo.app/api/v1`                                         |
| `WEPILO_TENANT_SLUG` | `wrangler.jsonc` vars | Your agency slug, sent as `x-tenant-slug` (the only header browser code sends) |
| `WEPILO_API_KEY`     | Worker **secret**     | Optional. Used server-side as `x-api-key` when set. Never in the browser or repo. |

## Deploy

```sh
pnpm wrangler secret put WEPILO_API_KEY   # optional
pnpm build && pnpm wrangler deploy
```

## Design

- **Components are shadcn/ui** (`src/components/ui`, added with `npx shadcn add …`), themed by the CSS variables in `src/styles/global.css` (Wepilo blue primary, warm ink; Rubik for h1, h2 and the wordmark, Google Sans for everything else). React runs only where a component needs it: the header (Navigation Menu, Sheet, Accordion, Dropdown Menu), the card rows (Carousel) and the selects. Pagination, Input and Button render as plain HTML.
- **Icons are Pikaicons.** In React, `@pikaicons/react`; shadcn files import theirs from `src/components/ui/pika.tsx` instead of lucide (change the import line after each `shadcn add`). In Astro, `<Icon name="…" />` with SVGs from `npx pikaicons add`.
- **Explore page kit** (reusable, not tied to trips or Wepilo):
  - `src/lib/facets.ts` holds the filter rules, run on the server and in the browser alike: checkbox facets (OR within a facet, AND across facets) and min/max ranges, read from and written to the URL.
  - `src/components/explore/` has `FilterBar` (the row), `FilterChip` (a pill with a popover), `FiltersDialog` (every filter in one dialog, with "Show N results"), `FacetCheckboxes` and `FacetRange`.
  - The Astro side has `ListingCard`, `ResultsSummary`, `EmptyState` and `DifficultyMeter`.
  - `src/lib/explore.ts` is the only trip-specific part: it turns Wepilo trips into facets.
- `FieldSelect.tsx` composes shadcn's Combobox (Popover + Command) for Astro forms; `Rail.tsx` + `RailItem.astro` put Astro-rendered cards in shadcn's Carousel.

## Routes

| Path                         | Content                                                        |
| ---------------------------- | -------------------------------------------------------------- |
| `/`                          | `GET /site` homepage sections, in the agency's order           |
| `/trips`                     | Search, sort, destination and category filters                 |
| `/trips/{slug}`              | Trip page, departures with seats left, "Ask about this date"   |
| `/trips/category/{handle}`, `/categories` | Trip styles                                       |
| `/destinations[/{handle}]`   | Countries, regions, cities and their trips                     |
| `/blog[/{slug}]`             | Journal                                                        |
| `/contact`                   | Contact form (plus the `contact` info page if it exists)       |
| `/{slug}`                    | Info pages (About, Terms…)                                     |
| `/{lang}/…`                  | Every route in each extra language published in Wepilo         |
| `/sitemap.xml`, `/robots.txt`|                                                                |
| `/api/enquire`               | Form proxy to `POST /inquiries` (never cached)                 |

## Caching

Everything from Wepilo (trips, pages, posts, places, departures) is cached for at most 60 seconds at the edge, and for
10 seconds in the Worker's memory, so edits in Wepilo show on the site within a minute. Pages send
`max-age=0, s-maxage=60`: browsers always recheck. Form posts are never cached.
