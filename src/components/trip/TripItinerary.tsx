import * as React from 'react';
import { sized, srcset } from '@/lib/images';
import { LangProvider, useT } from '@/lib/i18n-react';
import { cn } from 'cn';
import { PikaIcon } from '@pikaicons/react';
import { ArrowDownIcon, ArrowUpIcon, CheckTickCircleIcon, ClockIcon, MapIcon, PlusCircleIcon } from '@pikaicons/core-free';
import { usePickedAddons } from '@/lib/enquiry-addons';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious, type CarouselApi } from '@/components/ui/carousel';
import cup from '@/components/icons/coffee-cup-01.svg?raw';
import home from '@/components/icons/home-default.svg?raw';
import Lightbox from './Lightbox';

// Per-day facts: an icon for each kind (Pikaicons; the cup and house come as SVG files).
const raw = (svg: string) => <span aria-hidden="true" className="block size-5 shrink-0 [&>svg]:size-full" dangerouslySetInnerHTML={{ __html: svg.replace(/\s(width|height)="\d+"/g, '') }} />;
const ICONS: Record<string, React.ReactNode> = {
  Walking: <PikaIcon icon={ClockIcon} size={20} />,
  Distance: <PikaIcon icon={MapIcon} size={20} />,
  Ascent: <PikaIcon icon={ArrowUpIcon} size={20} />,
  Descent: <PikaIcon icon={ArrowDownIcon} size={20} />,
  Meals: raw(cup),
  Stay: raw(home),
};

/**
 * Day by day (shadcn Accordion) on a timeline: a numbered dot per day, the title, the
 * day's stats once opened. Every day's text is in the HTML (force-mounted) for search
 * engines; closed days are only hidden. "Open all" toggles every day.
 */
export type DayAddon = { name: string; price: string | null; text: string | null; href: string };
export type DayIncluded = { name: string; kind: string; text: string | null; image: string | null };
export type ItineraryDay = { day: number; title: string; html: string | null; stats: [string, string][]; images: string[]; included?: DayIncluded[]; addons?: DayAddon[] };

// What kind of thing an included product is, for the small label above its name.
const KIND: Record<string, string> = { ACCOMMODATION: 'Stay', MEAL: 'Meal', TRANSPORT: 'Transport', ACTIVITY: 'Activity' };

type Props = { days: ItineraryDay[]; title: string; subtitle?: string | null; titleClass?: string; /** Cleaned HTML shown under the heading. */ intro?: string | null };

export default function TripItinerary({ lang, ...props }: Props & { lang?: string }) {
  return (
    <LangProvider lang={lang}>
      <Itinerary {...props} />
    </LangProvider>
  );
}

function Itinerary({ days, title, subtitle, titleClass, intro }: Props) {
  const t = useT();
  const ids = days.map((d) => String(d.day));
  const [open, setOpen] = React.useState<string[]>(ids.slice(0, 1));
  const all = open.length === ids.length;

  return (
    <div>
      <div className="mb-4 flex items-end justify-between gap-4">
        <div>
          <h2 className={titleClass}>{title}</h2>
          {subtitle && <p className="mt-1 text-[15px] text-ink-2">{subtitle}</p>}
        </div>
        <button type="button" onClick={() => setOpen(all ? [] : ids)} className="text-[15px] font-semibold underline decoration-brand decoration-2 underline-offset-[6px]">
          {all ? t('Close all days') : t('Open all days')}
        </button>
      </div>
      {intro && <div className="rich mb-4 prose-p:text-[17px]" dangerouslySetInnerHTML={{ __html: intro }} />}
      <Accordion type="multiple" value={open} onValueChange={setOpen} className="relative">
        {days.map((d, i) => (
          <AccordionItem key={d.day} value={String(d.day)} className="group/day relative border-0 pl-14 not-last:border-b-0">
            {/* The timeline: a line from this day's dot to the next one. */}
            {i < days.length - 1 && <span aria-hidden="true" className="absolute top-[50px] -bottom-3.5 left-[17px] w-0.5 bg-line" />}
            <span
              aria-hidden="true"
              className="absolute top-3.5 left-0 z-10 grid size-9 place-items-center rounded-full border-2 border-white bg-wash text-[14px] font-bold text-ink ring-1 ring-line transition-colors group-data-[state=open]/day:bg-ink group-data-[state=open]/day:text-white"
            >
              {d.day}
            </span>
            <AccordionTrigger className="items-center py-4 text-left text-[17px] font-semibold hover:no-underline">
              <span>
                <span className="block text-[13px] font-semibold tracking-[0.06em] text-ink-2 uppercase">{t('Day {n}', { n: d.day })}</span>
                {d.title}
              </span>
            </AccordionTrigger>
            <AccordionContent forceMount className="pb-5 text-[16px] leading-relaxed text-ink-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_p+p]:mt-3 [&_ul]:list-disc [&_ul]:pl-5" hidden={!open.includes(String(d.day))}>
              {d.html && <div dangerouslySetInnerHTML={{ __html: d.html }} />}
              {d.stats.length > 0 && (
                <dl className="mt-4 grid gap-2.5">
                  {d.stats.map(([k, v]) => (
                    <div key={k} className="flex items-center gap-3 text-[16px]">
                      <span className="text-brand">{ICONS[k]}</span>
                      <dt className="font-medium text-ink">{k}:</dt>
                      <dd className="-ml-1.5 text-ink">{v}</dd>
                    </div>
                  ))}
                </dl>
              )}
              {d.images.length > 0 && <DayPhotos images={d.images} title={`Day ${d.day}: ${d.title}`} />}
              {!!d.included?.length && (
                <ul className="not-prose mt-5 grid gap-3 [&_p]:m-0" aria-label={t('Included in this day')}>
                  {d.included.map((p) => (
                    <li key={p.name} className="flex gap-4 rounded-2xl border border-line p-3">
                      {p.image ? (
                        <img src={sized(p.image, 320)} alt="" loading="lazy" decoding="async" className="size-20 shrink-0 rounded-xl object-cover sm:size-24" />
                      ) : null}
                      <div className="min-w-0 flex-1 py-1">
                        <p className="text-[13px] font-semibold tracking-wide text-ink-2 uppercase">{t(KIND[p.kind] ?? 'Included')}</p>
                        <p className="text-[16px] font-semibold">{p.name}</p>
                        {p.text && <p className="mt-0.5 line-clamp-2 text-[15px] text-ink-2">{p.text}</p>}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              {!!d.addons?.length && (
                <div className="not-prose mt-5 [&_p]:m-0">
                  <p className="text-[14px] font-semibold tracking-wide text-ink-2 uppercase">{t('Optional extras')}</p>
                  <ul className="mt-2 grid gap-2">
                    {d.addons.map((p) => (
                      <li key={p.name} className="flex items-center gap-3 rounded-xl bg-wash px-4 py-3">
                        <div className="min-w-0 flex-1">
                          <p className="text-[15px] font-semibold">{p.name}</p>
                          {p.text && <p className="line-clamp-1 text-[14px] text-ink-2">{p.text}</p>}
                        </div>
                        {p.price && <span className="shrink-0 text-[15px] font-semibold">+{p.price}</span>}
                        <DayAddonLink name={p.name} href={p.href} />
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  );
}

/** A day's photos: one at a time with arrows and a 1/N counter; a click opens it full screen. */
function DayPhotos({ images, title }: { images: string[]; title: string }) {
  const t = useT();
  const [api, setApi] = React.useState<CarouselApi>();
  const [at, setAt] = React.useState(0);
  const [view, setView] = React.useState<'grid' | number | null>(null);
  React.useEffect(() => {
    if (!api) return;
    const on = () => setAt(api.selectedScrollSnap());
    api.on('select', on);
    return () => void api.off('select', on);
  }, [api]);
  const arrow = 'top-1/2 size-11 -translate-y-1/2 border-0 bg-white text-ink shadow-[0_2px_12px_rgb(0_0_0/0.18)] hover:bg-wash disabled:hidden';

  return (
    <div className="mt-5">
      <Carousel setApi={setApi} opts={{ loop: false }} className="overflow-hidden rounded-2xl" aria-label={t('{title}, photos', { title })}>
        <CarouselContent className="ml-0">
          {images.map((src, k) => (
            <CarouselItem key={src} className="pl-0">
              <button type="button" onClick={() => setView(k)} className="block aspect-[16/9] w-full bg-wash outline-none focus-visible:ring-3 focus-visible:ring-ring/50" aria-label={t('Open photo {n} of {total}', { n: k + 1, total: images.length })}>
                <img src={sized(src, 960)} srcSet={srcset(src, 1600)} sizes="(min-width: 1024px) 640px, 100vw" alt="" loading="lazy" decoding="async" className="size-full object-cover" />
              </button>
            </CarouselItem>
          ))}
        </CarouselContent>
        {images.length > 1 && (
          <>
            <CarouselPrevious className={cn(arrow, 'left-4')} label={t('Previous photo')} />
            <CarouselNext className={cn(arrow, 'right-4')} label={t('Next photo')} />
            <span className="pointer-events-none absolute right-4 bottom-4 rounded-full bg-black/60 px-3 py-1 text-[14px] font-medium text-white tabular-nums">
              {at + 1} / {images.length}
            </span>
          </>
        )}
      </Carousel>
      <Lightbox images={images} title={title} view={view} onView={setView} grid={false} />
    </div>
  );
}

/** A day's optional extra: adds it to the enquiry (see EnquirySheet), or shows it is added. */
function DayAddonLink({ name, href }: { name: string; href: string }) {
  const t = useT();
  const added = usePickedAddons().includes(name);
  return (
    <a
      href={href}
      data-enquire
      data-addon={name}
      aria-pressed={added}
      className={cn('inline-flex shrink-0 items-center gap-1 text-[14px] font-semibold underline-offset-4 hover:underline', added ? 'text-[oklch(50%_0.14_155)]' : 'text-brand')}
    >
      {added ? t('Added') : t('Add')}
      <PikaIcon icon={added ? CheckTickCircleIcon : PlusCircleIcon} size={16} />
    </a>
  );
}
