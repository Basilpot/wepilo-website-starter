import * as React from 'react';
import { translator } from '@/lib/i18n';
import { buttonVariants } from '@/components/ui/button';
import { Carousel, CarouselContent, CarouselNext, CarouselPrevious } from '@/components/ui/carousel';
import { cn } from 'cn';

/**
 * A titled row of cards on shadcn's Carousel. The cards are rendered by Astro (children)
 * as <RailItem>s; Embla finds them by data-slot, since Astro wraps slot content in its own element.
 */
type Props = {
  title: string;
  subtitle?: string | null;
  more?: { label: string; href: string } | null;
  children?: React.ReactNode;
  lang?: string;
};

const more = cn(buttonVariants({ variant: 'link' }), 'h-auto px-0 text-[15px] font-semibold text-foreground underline decoration-brand decoration-2 underline-offset-[6px]');

export default function Rail({ title, subtitle, more: link, children, lang }: Props) {
  const t = translator(lang);
  return (
    <Carousel opts={{ align: 'start', slides: '[data-slot="carousel-item"]' }} className="wrap mt-14 md:mt-20" aria-label={title}>
      <div className="flex items-end justify-between gap-6">
        <div>
          <h2 className="text-[26px] leading-tight md:text-[32px]">{title}</h2>
          {subtitle && <p className="mt-1.5 text-[16px] text-muted-foreground">{subtitle}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-4">
          {link && <a href={link.href} className={cn(more, 'max-sm:hidden')}>{link.label}</a>}
          <div className="flex gap-2 max-lg:hidden">
            <CarouselPrevious className="static inset-auto my-0 size-9 translate-y-0" label={t('Previous')} />
            <CarouselNext className="static inset-auto my-0 size-9 translate-y-0" label={t('Next')} />
          </div>
        </div>
      </div>
      <CarouselContent className="mt-6 -ml-6">{children}</CarouselContent>
      {link && <a href={link.href} className={cn(more, 'mt-4 sm:hidden')}>{link.label}</a>}
    </Carousel>
  );
}
