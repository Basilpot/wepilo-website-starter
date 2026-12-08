import * as React from 'react';
import { sized } from '@/lib/images';
import { translator } from '@/lib/i18n';
import { buttonVariants } from '@/components/ui/button';
import { Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from '@/components/ui/drawer';
import { cn } from 'cn';
import type { ProductView } from '@/lib/products';
import { PikaIcon } from '@pikaicons/react';
import { CheckTickCircleIcon, PlusCircleIcon } from '@pikaicons/core-free';
import { XIcon } from '@/components/ui/pika';
import { usePickedAddons } from '@/lib/enquiry-addons';

/**
 * The trip's optional extras, collapsed to one line each (name and price). "See details"
 * opens a bottom drawer with the full descriptions and photos. "Add to my enquiry" keeps
 * the extra for the enquiry form (data-addon, see EnquirySheet); clicked again, it is removed.
 */
type Props = { products: ProductView[]; ask: string; intro?: string; lang?: string };

const SHOWN = 4;

export default function TripAddons({ products, ask, intro, lang }: Props) {
  const t = translator(lang);
  const [open, setOpen] = React.useState(false);
  const href = (name: string) => ask.replace('{name}', encodeURIComponent(name));
  const picked = usePickedAddons();

  return (
    <section className="grid gap-4" aria-labelledby="addons-title">
      <div>
        <h2 id="addons-title" className="text-[24px] leading-tight md:text-[28px]">{t('Add-ons')}</h2>
        {intro && <p className="mt-2 text-[16px] text-ink-2">{intro}</p>}
      </div>

      <ul className="grid divide-y divide-line rounded-2xl border border-line">
        {products.slice(0, SHOWN).map((p) => (
          <li key={p.id} className="flex items-baseline justify-between gap-4 px-4 py-3 text-[16px]">
            <span className="min-w-0 truncate">
              {picked.includes(p.name) && <PikaIcon icon={CheckTickCircleIcon} size={16} className="mr-1.5 inline -translate-y-px text-[oklch(50%_0.14_155)]" />}
              {p.name}
            </span>
            {p.price && <span className="shrink-0 font-semibold tabular-nums">+{p.price}</span>}
          </li>
        ))}
      </ul>

      <button type="button" onClick={() => setOpen(true)} className={cn(buttonVariants({ variant: 'outline' }), 'h-11 w-fit rounded-full border-ink px-5 text-[15px] font-semibold')}>
        {products.length > SHOWN ? t('See all {n} add-ons', { n: products.length }) : t('See details')}
      </button>

      <Drawer open={open} onOpenChange={setOpen}>
        <DrawerContent className="max-h-[90dvh]">
          <DrawerClose
            aria-label={t('Close')}
            className="absolute top-4 right-4 z-10 inline-flex h-10 items-center gap-2 rounded-full px-3 text-ink-2 transition-colors hover:bg-wash hover:text-ink md:top-5 md:right-6"
          >
            <kbd className="hidden rounded-md border border-line px-1.5 py-0.5 font-sans text-[12px] font-medium md:inline">Esc</kbd>
            <XIcon className="size-[22px]" />
          </DrawerClose>
          <div className="mx-auto w-full max-w-3xl overflow-y-auto px-5 pt-4 pb-10 md:px-8">
            <DrawerHeader className="p-0 pb-6 group-data-[vaul-drawer-direction=bottom]/drawer-content:text-left">
              <DrawerTitle className="font-display text-[24px] leading-tight font-bold md:text-[28px]">{t('Add-ons')}</DrawerTitle>
              <DrawerDescription className="text-[16px] text-ink-2">
                {intro ?? t('Optional extras you can add to this trip.')}
              </DrawerDescription>
            </DrawerHeader>
            <ul className="grid divide-y divide-line">
              {products.map((p) => (
                <li key={p.id} className="flex gap-4 py-5">
                  {p.image && <img src={sized(p.image, 320)} alt="" loading="lazy" decoding="async" className="size-20 shrink-0 rounded-xl object-cover md:size-24" />}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-4">
                      <h3 className="text-[17px] leading-snug font-semibold">{p.name}</h3>
                      {p.price && <p className="shrink-0 text-[17px] font-semibold tabular-nums">+{p.price}</p>}
                    </div>
                    {p.text && <p className="mt-1.5 text-[15px] leading-relaxed text-ink-2">{p.text}</p>}
                    <a
                      href={href(p.name)}
                      data-enquire
                      data-addon={p.name}
                      aria-pressed={picked.includes(p.name)}
                      className={cn(
                        'mt-2 inline-flex items-center gap-1.5 text-[15px] font-semibold underline-offset-4 hover:underline',
                        picked.includes(p.name) ? 'text-[oklch(50%_0.14_155)]' : 'text-brand',
                      )}
                    >
                      {picked.includes(p.name) ? t('Added to my enquiry') : t('Add to my enquiry')}
                      <PikaIcon icon={picked.includes(p.name) ? CheckTickCircleIcon : PlusCircleIcon} size={18} />
                    </a>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </DrawerContent>
      </Drawer>
    </section>
  );
}
