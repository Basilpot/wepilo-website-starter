// Secrets and optional vars live outside wrangler.jsonc, so `wrangler types` may not see them.
declare namespace Cloudflare {
  interface Env {
    /** Optional server-side secret from Wepilo → Settings → API keys. Never exposed to the browser. */
    WEPILO_API_KEY?: string;
    WEPILO_API_URL?: string;
    WEPILO_TENANT_SLUG?: string;
  }
}

declare namespace App {
  interface Locals {
    /** Current language code, e.g. "en". */
    lang: string;
    /** Language passed to the API (undefined for the default language). */
    apiLang: string | undefined;
    /** URL prefix for the current language ("" for the default, "/de" otherwise). */
    prefix: string;
    /** Path without the language prefix. */
    path: string;
    site: import('./types').Site | null;
    /** ISO code of the currency prices are stored in, e.g. USD. */
    currency: string;
    /** This page's path in each language, when its address differs by language (translated slugs). */
    paths?: Record<string, string>;
  }
}
