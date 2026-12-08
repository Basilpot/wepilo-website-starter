import * as React from 'react';
import { sized } from '@/lib/images';
import { LangProvider, useT } from '@/lib/i18n-react';
import Lightbox from './Lightbox';

/** A review's photos as thumbnails; a click opens them in the full-screen lightbox. */
function ReviewPhotosInner({ images, title }: { images: string[]; title: string }) {
  const t = useT();
  const [view, setView] = React.useState<'grid' | number | null>(null);
  return (
    <>
      <ul className="mt-4 flex gap-2 overflow-x-auto">
        {images.map((src, k) => (
          <li key={src} className="shrink-0">
            <a
              href={src}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
                e.preventDefault();
                setView(k);
              }}
              className="block size-24 overflow-hidden rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:size-28"
              aria-label={t('Open photo {n} of {total}', { n: k + 1, total: images.length })}
            >
              <img src={sized(src, 480)} alt="" loading="lazy" decoding="async" className="size-full object-cover transition-transform duration-300 hover:scale-105" />
            </a>
          </li>
        ))}
      </ul>
      <Lightbox images={images} title={title} view={view} onView={setView} grid={false} />
    </>
  );
}

/** The island: the page's language for everything inside. */
export default function ReviewPhotos({ lang, ...props }: { images: string[]; title: string } & { lang?: string }) {
  return (
    <LangProvider lang={lang}>
      <ReviewPhotosInner {...props} />
    </LangProvider>
  );
}
