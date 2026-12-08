import { api, safe } from './api';
import { formatPrice, stripHtml } from './format';
import type { Product } from './types';

/** A product as the site shows it: plain text, a formatted price and one image. */
export type ProductView = { id: number; name: string; text: string | null; price: string | null; image: string | null; kind: Product['type'] };

const view = (p: Product, currency: string): ProductView => ({
  id: p.id,
  name: p.name,
  text: stripHtml(p.description) || null,
  price: formatPrice(p.price, currency),
  image: p.images?.[0] ?? null,
  kind: p.type,
});

/**
 * Resolves product ids (from a day, a post or a page) to products, in the order given.
 * Products are loaded only when something has ids, and missing ones are skipped.
 */
export async function productsFor(idLists: (number[] | null | undefined)[], lang: string | undefined, currency: string) {
  const wanted = new Set(idLists.flatMap((l) => l ?? []));
  if (!wanted.size) return (_ids: number[] | null | undefined): ProductView[] => [];
  const all = await safe(api.products(lang), [] as Product[]);
  const byId = new Map(all.map((p) => [p.id, view(p, currency)]));
  return (ids: number[] | null | undefined) => (ids ?? []).map((id) => byId.get(id)).filter((p): p is ProductView => !!p);
}

export const productView = view;
