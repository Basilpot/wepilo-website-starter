import * as React from 'react';
import { sized, srcset } from '@/lib/images';
import { useT } from '@/lib/i18n-react';
import { cn } from 'cn';
import { PikaIcon } from '@pikaicons/react';
import { GridDashboardCircleIcon } from '@pikaicons/core-free';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { ChevronLeftIcon, ChevronRightIcon, XIcon } from '@/components/ui/pika';

/**
 * Full-screen photo viewer (shadcn Dialog). "grid" shows every photo; picking one, or
 * opening at an index, shows it large with a 1/N counter, arrows (and ← → keys) and a
 * button back to the grid. An optional link sits under the photo (e.g. Check availability).
 */
type Props = {
  images: string[];
  title: string;
  /** null: closed. "grid": all photos. A number: that photo, large. */
  view: 'grid' | number | null;
  onView: (v: 'grid' | number | null) => void;
  /** Show the grid button (the trip gallery has one; a day's photos don't). */
  grid?: boolean;
  action?: { label: string; href: string } | null;
};

const round = 'grid size-12 place-items-center rounded-full bg-white text-ink shadow-[0_2px_12px_rgb(0_0_0/0.16)] transition-colors hover:bg-wash outline-none focus-visible:ring-3 focus-visible:ring-ring/50';

export default function Lightbox({ images, title, view, onView, grid = true, action }: Props) {
  const t = useT();
  const n = images.length;
  const i = typeof view === 'number' ? view : null;
  const go = React.useCallback((d: number) => i !== null && onView((i + d + n) % n), [i, n, onView]);

  React.useEffect(() => {
    if (i === null) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [i, go]);

  // Swipe on touch screens.
  const start = React.useRef<number | null>(null);
  const alt = (k: number) => t('{title}, photo {n} of {total}', { title, n: k + 1, total: n });

  return (
    <Dialog open={view !== null} onOpenChange={(o) => !o && onView(null)}>
      <DialogContent
        showCloseButton={false}
        className="top-0! left-0! flex h-dvh w-screen max-w-none! translate-x-0! translate-y-0! flex-col gap-0! rounded-none! border-0 bg-white p-0! ring-0! sm:max-w-none!"
      >
        <DialogTitle className="sr-only">{title}: photos</DialogTitle>
        <DialogDescription className="sr-only">{n} photos. Use the arrow keys to move between them.</DialogDescription>

        <div className="flex shrink-0 items-center justify-between gap-4 p-4 md:p-6">
          <button type="button" onClick={() => onView(null)} aria-label={t('Close')} className={round}>
            <XIcon className="size-5" />
          </button>
          {i !== null && <p className="text-[16px] font-medium tabular-nums" aria-live="polite">{i + 1} / {n}</p>}
          {i !== null && grid ? (
            <button type="button" onClick={() => onView('grid')} aria-label={t('Show all photos')} className={round}>
              <PikaIcon icon={GridDashboardCircleIcon} size={20} />
            </button>
          ) : (
            <span className="size-12" />
          )}
        </div>

        {view === 'grid' ? (
          <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-8 md:px-12">
            <ul className="mx-auto grid max-w-[1400px] gap-3 sm:grid-cols-2 lg:grid-cols-3 md:gap-4">
              {images.map((src, k) => (
                <li key={src}>
                  <button type="button" onClick={() => onView(k)} className="group block aspect-[3/2] w-full overflow-hidden rounded-2xl bg-wash outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
                    <img src={sized(src, 640)} srcSet={srcset(src, 960)} sizes="(min-width: 768px) 33vw, 50vw" alt={alt(k)} loading="lazy" decoding="async" className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : i !== null ? (
          <div
            className="relative flex min-h-0 flex-1 flex-col items-center justify-center gap-6 px-4 pb-6 md:px-24"
            onTouchStart={(e) => (start.current = e.touches[0].clientX)}
            onTouchEnd={(e) => {
              if (start.current === null) return;
              const dx = e.changedTouches[0].clientX - start.current;
              if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
              start.current = null;
            }}
          >
            <img key={images[i]} src={sized(images[i], 1920)} srcSet={srcset(images[i])} sizes="100vw" alt={alt(i)} className="max-h-full min-h-0 max-w-full rounded-lg object-contain" />
            {n > 1 && (
              <>
                <button type="button" onClick={() => go(-1)} aria-label={t('Previous photo')} className={cn(round, 'absolute top-1/2 left-4 -translate-y-1/2 max-sm:hidden md:left-6')}>
                  <ChevronLeftIcon className="size-5" />
                </button>
                <button type="button" onClick={() => go(1)} aria-label={t('Next photo')} className={cn(round, 'absolute top-1/2 right-4 -translate-y-1/2 max-sm:hidden md:right-6')}>
                  <ChevronRightIcon className="size-5" />
                </button>
              </>
            )}
            {action && (
              <a href={action.href} onClick={() => onView(null)} className="inline-flex h-12 shrink-0 items-center rounded-full border-2 border-ink px-7 text-[16px] font-semibold transition-colors hover:bg-ink hover:text-white">
                {action.label}
              </a>
            )}
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
