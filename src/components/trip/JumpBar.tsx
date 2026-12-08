import * as React from 'react';
import { plural, translator } from '@/lib/i18n';
import { openEnquiry } from './EnquirySheet';
import { usePickedAddons } from '@/lib/enquiry-addons';
import { cn } from 'cn';
import { buttonVariants } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { ChevronDownIcon } from '@/components/ui/pika';

/**
 * A bar that slides in under the site header once the visitor scrolls past the photos:
 * "Jump to" (shadcn DropdownMenu) lists the page's sections, and on the right the price
 * with buttons to the dates and the enquiry form. Section links still work without it.
 */
type Props = {
  sections: { id: string; label: string }[];
  title: string;
  price?: string | null;
  /** Id of the element the bar appears after. */
  after: string;
  dates?: boolean;
  lang?: string;
};

export default function JumpBar({ sections, title, price, after, dates, lang }: Props) {
  const t = translator(lang);
  const picked = usePickedAddons();
  const [top, setTop] = React.useState(0);
  const [shown, setShown] = React.useState(false);
  const [active, setActive] = React.useState<string | null>(null);

  React.useEffect(() => {
    const header = document.querySelector('header');
    const start = document.getElementById(after);
    const update = () => {
      const h = header?.getBoundingClientRect().bottom ?? 0;
      const on = !!start && start.getBoundingClientRect().bottom < h;
      setTop(Math.max(0, h));
      setShown(on);
      // Where sticky things (the price card) sit: under the header, and under this bar when it shows.
      document.documentElement.style.setProperty('--trip-sticky', `${Math.max(0, h) + (on ? 64 : 0) + 24}px`);
      // The section whose top has passed the bar is the current one.
      let current: string | null = null;
      for (const s of sections) {
        const el = document.getElementById(s.id);
        if (el && el.getBoundingClientRect().top < h + 90) current = s.id;
      }
      setActive(current);
    };
    update();
    addEventListener('scroll', update, { passive: true });
    addEventListener('resize', update);
    return () => {
      removeEventListener('scroll', update);
      removeEventListener('resize', update);
    };
  }, [after, sections]);

  const go = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    // Land just below the header and this bar.
    const y = el.getBoundingClientRect().top + scrollY - top - 72;
    scrollTo({ top: y, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    history.replaceState(null, '', `#${id}`);
  };
  // Any in-page link on the trip page ("Check availability" → #dates and the like) lands
  // below the header and this bar, not under them.
  const goRef = React.useRef(go);
  goRef.current = go;
  React.useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest<HTMLAnchorElement>('a[href^="#"]');
      if (!a || e.defaultPrevented || a.hasAttribute('data-enquire') || e.metaKey || e.ctrlKey || e.button !== 0) return;
      const id = decodeURIComponent(a.hash.slice(1));
      if (!id || !document.getElementById(id)) return;
      e.preventDefault();
      goRef.current(id);
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);
  const current = sections.find((s) => s.id === active)?.label;

  return (
    <div
      style={{ top }}
      aria-hidden={!shown}
      inert={!shown}
      className={cn(
        'fixed inset-x-0 z-40 border-b border-line bg-background/95 backdrop-blur transition-[opacity,translate] duration-200',
        shown ? 'translate-y-0 opacity-100' : 'pointer-events-none -translate-y-2 opacity-0',
      )}
    >
      <nav aria-label={t('On this page')} className="wrap flex h-16 items-center gap-4">
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger className="group flex h-11 min-w-0 items-center gap-2 rounded-full bg-wash px-5 text-[15px] font-semibold outline-none hover:bg-[#efe9de] focus-visible:ring-3 focus-visible:ring-ring/50 sm:min-w-56">
            <span className="text-ink-2">{t('Jump to')}</span>
            {current && <span className="truncate max-sm:hidden">{current}</span>}
            <ChevronDownIcon className="ml-auto size-4 transition-transform group-data-[state=open]:rotate-180" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" sideOffset={8} className="w-64 rounded-2xl p-1.5">
            {sections.map((s) => (
              <DropdownMenuItem key={s.id} onSelect={() => go(s.id)} className={cn('rounded-xl px-3 py-2.5 text-[15px]', s.id === active && 'font-semibold text-brand')}>
                {s.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        <p className="min-w-0 flex-1 truncate text-[15px] font-semibold max-lg:hidden">{title}</p>

        <div className="ml-auto flex shrink-0 items-center gap-3">
          {price && (
            <p className="text-right text-[13px] leading-tight text-ink-2 max-sm:hidden">
              {t('From')} <span className="block text-[18px] font-bold text-ink">{price}</span>
            </p>
          )}
          {dates && (
            <button type="button" onClick={() => go('dates')} className={cn(buttonVariants({ variant: 'outline' }), 'h-11 rounded-full px-5 text-[15px] font-semibold max-sm:hidden')}>
              {t('Dates')}
            </button>
          )}
          <button type="button" data-enquiry-target onClick={() => openEnquiry()} className={cn(buttonVariants(), 'relative h-11 rounded-full px-5 text-[15px] font-semibold')}>
            {t('Make an enquiry')}
            {picked.length > 0 && (
              <span className="absolute -top-1.5 -right-1.5 grid size-6 place-items-center rounded-full border-2 border-white bg-ink text-[12px] font-bold text-white" aria-label={plural(t, picked.length, '{n} add-on picked', '{n} add-ons picked')}>
                {picked.length}
              </span>
            )}
          </button>
        </div>
      </nav>
    </div>
  );
}
