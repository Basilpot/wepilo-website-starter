import * as React from 'react';
import { sized, srcset } from '@/lib/images';
import { translator } from '@/lib/i18n';
import { PikaIcon } from '@pikaicons/react';
import { ArrowLeftIcon, ArrowRightIcon } from '@pikaicons/core-free';
import { cn } from 'cn';
import { Button } from '@/components/ui/button';
import { Carousel, CarouselContent, CarouselItem, type CarouselApi } from '@/components/ui/carousel';

/**
 * Quote on the left, traveller photos sliding on the right (shadcn Carousel).
 * The quote follows the photo in front; arrows sit under the quote.
 */
export type Story = { id: string | number; quote: string; author: string; rating?: number | null; image?: string | null; trip?: string | null };

type Props = { title: string; stories: Story[]; lang?: string };

export default function Testimonials({ title, stories, lang }: Props) {
  const tr = translator(lang);
  const [api, setApi] = React.useState<CarouselApi>();
  const [index, setIndex] = React.useState(0);
  const [can, setCan] = React.useState({ prev: false, next: false });

  React.useEffect(() => {
    if (!api) return;
    const sync = () => {
      setIndex(api.selectedScrollSnap());
      setCan({ prev: api.canScrollPrev(), next: api.canScrollNext() });
    };
    sync();
    api.on('select', sync).on('reInit', sync);
    return () => {
      api.off('select', sync).off('reInit', sync);
    };
  }, [api]);

  const s = stories[Math.min(index, stories.length - 1)];
  const arrow = 'size-9 rounded-full';

  return (
    <section className="wrap mt-14 md:mt-20" aria-label={title}>
      <h2 className="text-[26px] leading-tight md:text-[32px]">{title}</h2>
      <div className="mt-6 grid gap-8 md:grid-cols-[minmax(0,360px)_minmax(0,1fr)] md:gap-12">
        <div className="flex flex-col">
          <figure aria-live="polite">
            {s.rating ? (
              <p className="text-[18px] tracking-[2px] text-star" aria-label={tr('{n} out of 5', { n: s.rating })}>
                {'★'.repeat(Math.round(s.rating))}
              </p>
            ) : null}
            <blockquote className="mt-3 text-[22px] leading-snug font-semibold tracking-[-0.01em] md:text-[24px]">“{s.quote}”</blockquote>
            <figcaption className="mt-5">
              <span className="block text-[16px] font-medium">{s.author}</span>
              {s.trip && <span className="block text-[15px] text-muted-foreground">{s.trip}</span>}
            </figcaption>
          </figure>
          {stories.length > 1 && (
            <div className="mt-8 flex gap-2 md:mt-auto md:pt-10">
              <Button variant="secondary" size="icon" className={arrow} disabled={!can.prev} onClick={() => api?.scrollPrev()} aria-label={tr('Previous story')}>
                <PikaIcon icon={ArrowLeftIcon} size={16} />
              </Button>
              <Button size="icon" className={arrow} disabled={!can.next} onClick={() => api?.scrollNext()} aria-label={tr('Next story')}>
                <PikaIcon icon={ArrowRightIcon} size={16} />
              </Button>
            </div>
          )}
        </div>

        <Carousel setApi={setApi} opts={{ align: 'start' }} className="min-w-0">
          <CarouselContent className="-ml-4">
            {stories.map((t, i) => (
              <CarouselItem key={t.id} className={cn('pl-4', stories.length > 1 ? 'basis-[85%] lg:basis-[62%]' : 'basis-full lg:basis-[62%]')}>
                <button
                  type="button"
                  onClick={() => api?.scrollTo(i)}
                  className={cn('relative block aspect-[4/5] w-full overflow-hidden rounded-2xl bg-wash text-left transition-opacity md:aspect-square', i !== index && 'opacity-70 hover:opacity-100')}
                  aria-label={tr('Story from {name}', { name: t.author })}
                  aria-current={i === index}
                >
                  {t.image ? (
                    <img src={sized(t.image, 640)} srcSet={srcset(t.image, 1280)} sizes="(min-width: 768px) 40vw, 90vw" alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />
                  ) : (
                    <span aria-hidden="true" className="absolute inset-0 grid place-items-center text-[160px] leading-none font-bold text-brand/20">“</span>
                  )}
                </button>
              </CarouselItem>
            ))}
          </CarouselContent>
        </Carousel>
      </div>
    </section>
  );
}
