import * as React from 'react';
import { sized, srcset } from '@/lib/images';
import { LangProvider, useT } from '@/lib/i18n-react';
import { cn } from 'cn';
import { PikaIcon } from '@pikaicons/react';
import { PhotoImageIcon } from '@pikaicons/core-free';
import Lightbox from './Lightbox';

/**
 * The trip's photos: one large on the left, up to four smaller on the right (fewer
 * photos, fewer tiles). A tile opens that photo full screen; "View all" opens the grid.
 */
type Props = { images: string[]; title: string; action?: { label: string; href: string } | null };

function TripGalleryInner({ images, title, action }: Props) {
  const t = useT();
  const [view, setView] = React.useState<'grid' | number | null>(null);
  const show = (i: number) => setView(i);
  if (!images.length) return null;

  const side = images.slice(1, 5);
  const alt = (i: number) => (i === 0 ? title : t('{title}, photo {n}', { title, n: i + 1 }));
  // Right column: 1 photo fills it, 2 stack, 3–4 make a 2×2 grid (3: the last spans both rows).
  const sideGrid = side.length <= 2 ? 'grid-cols-1' : 'grid-cols-2';

  return (
    <>
      <div className={cn('relative grid h-[260px] gap-2 overflow-hidden rounded-2xl sm:h-[380px] lg:h-[440px]', side.length && 'md:grid-cols-[1.6fr_1fr]')}>
        <button type="button" onClick={() => show(0)} className="group relative min-h-0 overflow-hidden bg-wash outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
          <img src={sized(images[0], 1280)} srcSet={srcset(images[0])} sizes="(min-width: 1024px) 60vw, 100vw" alt={alt(0)} loading="eager" fetchPriority="high" decoding="async" className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.02]" />
        </button>
        {side.length > 0 && (
          <div className={cn('grid min-h-0 gap-2 max-md:hidden', sideGrid)}>
            {side.map((src, n) => (
              <button
                key={src}
                type="button"
                onClick={() => show(n + 1)}
                className={cn('group relative min-h-0 overflow-hidden bg-wash outline-none focus-visible:ring-3 focus-visible:ring-ring/50', side.length === 3 && n === 2 && 'col-start-2 row-span-2 row-start-1')}
              >
                <img src={sized(src, 640)} srcSet={srcset(src, 960)} sizes="(min-width: 1024px) 25vw, 50vw" alt={alt(n + 1)} loading="lazy" decoding="async" className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
              </button>
            ))}
          </div>
        )}
        {images.length > 1 && (
          <button
            type="button"
            onClick={() => setView('grid')}
            className="absolute right-4 bottom-4 inline-flex h-10 items-center gap-2 rounded-full bg-white px-4 text-[15px] font-semibold text-ink shadow-[0_2px_10px_rgb(0_0_0/0.18)] transition-colors hover:bg-wash"
          >
            <PikaIcon icon={PhotoImageIcon} size={18} />
            {t('View all {n}', { n: images.length })}
          </button>
        )}
      </div>

      <Lightbox images={images} title={title} view={view} onView={setView} action={action} />
    </>
  );
}

/** The island: the page's language for everything inside. */
export default function TripGallery({ lang, ...props }: Props & { lang?: string }) {
  return (
    <LangProvider lang={lang}>
      <TripGalleryInner {...props} />
    </LangProvider>
  );
}
