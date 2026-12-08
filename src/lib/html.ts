import { FilterXSS, getDefaultWhiteList } from 'xss';

/** Sanitiser for rich text written in the Wepilo editor. Strips scripts, handlers and unsafe URLs. */
const whiteList = getDefaultWhiteList();
for (const tag of ['p', 'div', 'span', 'h2', 'h3', 'h4', 'h5', 'h6', 'figure', 'figcaption', 'blockquote', 'table', 'thead', 'tbody', 'tr', 'th', 'td']) {
  whiteList[tag] = [...new Set([...(whiteList[tag] ?? []), 'class', 'id'])];
}
whiteList.img = ['src', 'alt', 'title', 'width', 'height'];
whiteList.a = ['href', 'title', 'target', 'rel'];
whiteList.iframe = ['src', 'width', 'height', 'title', 'allowfullscreen', 'loading'];

const EMBED = /^https:\/\/(www\.youtube(-nocookie)?\.com\/embed\/|player\.vimeo\.com\/video\/|www\.google\.com\/maps\/embed)/;

const filter = new FilterXSS({
  whiteList,
  stripIgnoreTag: true,
  stripIgnoreTagBody: ['script', 'style', 'noscript'],
  onTagAttr(tag, name, value) {
    if (tag === 'iframe' && name === 'src' && !EMBED.test(value)) return '';
    return undefined;
  },
});

export const clean = (html: string | null | undefined) =>
  html ? filter.process(html).replace(/<img /g, '<img loading="lazy" decoding="async" ') : '';

/** JSON for a <script type="application/ld+json">, with "<" escaped so it can't close the tag. */
export const jsonLd = (data: unknown) => {
  if (data == null || data === '') return null;
  let value = data;
  if (typeof data === 'string') {
    try {
      value = JSON.parse(data);
    } catch {
      return null;
    }
  }
  return JSON.stringify(value).replace(/</g, '\\u003c');
};

const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * Text from a dashboard field that may be plain text or HTML. Plain text becomes
 * paragraphs (a blank line starts a new one, a single line break stays a break);
 * HTML is cleaned as usual.
 */
export const textOrHtml = (body: string | null | undefined) => {
  if (!body?.trim()) return '';
  if (/<\/?[a-z][^>]*>/i.test(body)) return clean(body);
  return body
    .trim()
    .split(/\n\s*\n/)
    .map((p) => `<p>${escapeHtml(p.trim()).replace(/\n/g, '<br>')}</p>`)
    .join('');
};
