/**
 * The site's own words
 * --------------------
 * Content (trips, posts, pages, homepage text) comes translated from Wepilo. These are the
 * words the site itself writes: buttons, labels, headings. The English text is the key, so
 * code reads naturally (`t('Find trips')`) and anything without a translation stays English.
 *
 * `{name}` placeholders are filled from the second argument: t('{n} days', { n: 12 }).
 * Astro pages: `const t = translator(Astro.locals.lang)`. React islands get `lang` as a prop
 * and call `translator(lang)` themselves (an island can't read Astro.locals).
 *
 * The dictionaries stay on the server. In the browser, islands read the page's one language
 * from the JSON Base.astro writes (#hq-dict), so English pages ship no dictionary at all.
 */
import { de } from './i18n/de';
import { es } from './i18n/es';

export type Dict = Record<string, string>;
export type T = (text: string, vars?: Record<string, string | number>) => string;

const DICTS: Record<string, Dict> = import.meta.env.SSR ? { de, es } : {};

/** The page's dictionary, for Base.astro to hand to the browser. */
export const dictionary = (lang: string | null | undefined): Dict | undefined => (lang ? DICTS[lang] : undefined);

let fromPage: { lang: string; dict: Dict } | null | undefined;
function browserDict(lang: string): Dict | undefined {
  if (fromPage === undefined) {
    const el = typeof document !== 'undefined' ? document.getElementById('hq-dict') : null;
    fromPage = el ? (JSON.parse(el.textContent || 'null') as { lang: string; dict: Dict } | null) : null;
  }
  return fromPage?.lang === lang ? fromPage.dict : undefined;
}

export function translator(lang: string | null | undefined): T {
  const dict = !lang ? undefined : import.meta.env.SSR ? DICTS[lang] : browserDict(lang);
  return (text, vars) => {
    const out = dict?.[text] ?? text;
    return vars ? out.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m)) : out;
  };
}

/** One or many: plural(t, n, '{n} day', '{n} days'). */
export const plural = (t: T, n: number, one: string, other: string) => t(n === 1 ? one : other, { n });

/** The locale dates and numbers are written in for a language. */
export const locale = (lang: string | null | undefined) =>
  ({ en: 'en-GB', de: 'de-DE', es: 'es-ES' })[lang ?? 'en'] ?? lang ?? 'en-GB';
