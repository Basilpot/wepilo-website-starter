/**
 * Sized images. Agency photos are served from /media/<file> (see pages/media/[...path].ts),
 * which resizes on request: /media/x.jpg?w=640. Only these widths are made, so each photo has
 * a handful of copies at most.
 */
export const WIDTHS = [320, 480, 640, 960, 1280, 1600, 1920] as const;

const ours = (src: string) => /\/media\/[^?]+\.(jpe?g|png|webp)$/i.test(src);

/** One size: the smallest of WIDTHS at least `w` wide. Other images come back unchanged. */
export function sized(src: string | null | undefined, w: number): string {
  if (!src) return '';
  if (!ours(src)) return src;
  const width = WIDTHS.find((x) => x >= w) ?? WIDTHS[WIDTHS.length - 1];
  return `${src}?w=${width}`;
}

/** srcset from `min` up to `max` pixels wide, for <img srcset sizes>. Empty for other images. */
export function srcset(src: string | null | undefined, max = 1920, min = 320): string | undefined {
  if (!src || !ours(src)) return undefined;
  return WIDTHS.filter((w) => w >= min && w <= max)
    .map((w) => `${src}?w=${w} ${w}w`)
    .join(', ');
}
