import * as React from 'react';
import { sized } from '@/lib/images';
import { PikaIcon } from '@pikaicons/react';
import { BurgerMenuThreeIcon, ChatIcon, GlobeIcon, ArrowRightIcon } from '@pikaicons/core-free';
import { cn } from 'cn';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { buttonVariants } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from '@/components/ui/navigation-menu';
import ChatPill from '@/components/ChatPill';
import Flag, { nativeName } from '@/components/Flag';
import { translator } from '@/lib/i18n';
import { ChevronDownIcon } from '@/components/ui/pika';
import AnnouncementBar, { ANNOUNCEMENT_HEIGHT } from '@/components/AnnouncementBar';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';

/**
 * Site header on shadcn: Navigation Menu for the dropdowns, Sheet + Accordion on phones,
 * Dropdown Menu for languages. With `overlay` it is transparent over the hero video
 * until you scroll or open a menu.
 */
export type MenuItem = { label: string; href: string; image?: string | null; note?: string };
/** tiles: photo cards (places). list: rows with a thumbnail (trips). */
export type Menu = { id: string; label: string; lede: string; all: { label: string; href: string }; items: MenuItem[]; layout?: 'tiles' | 'list'; };
type Link = { label: string; href: string; current?: boolean };

type Props = {
  brand: string;
  logo?: string | null;
  home: string;
  menus: Menu[];
  links: Link[];
  contact: Link;
  /** e.g. "EN/USD $" */
  locale: string;
  /** Wepilo's announcement, shown above the header until the visitor closes it. */
  announcement?: { text: string; href?: string | null } | null;
  /** WhatsApp chat link (wa.me). Replaces the currency label in the header when set. */
  whatsapp?: string | null;
  languages: { code: string; href: string; current: boolean }[];
  overlay?: boolean;
  /** Language of the page, for the header's own words. */
  lang?: string;
  /** Search form for the phone menu, rendered by Astro. */
  search?: React.ReactNode;
  /** Slim search for the header row (wide screens). On a page with a hero search
   *  (`[data-hero-search]`), it appears once that one has scrolled away. */
  bar?: React.ReactNode;
};

// The icon-over-label utilities (globe, contact, menu).
const util =
  'flex flex-col items-center gap-1 rounded-xl px-3 py-1.5 text-[13px] font-medium transition-colors hover:bg-foreground/5 group-data-[clear=true]/h:hover:bg-white/10';
// Wordmark: the name as one word in capitals (Your Agency → YOURAGENCY).
const wordmark = (name: string) => name.replace(/\s+/g, '').toUpperCase();

export default function SiteHeader({ brand, logo, home, menus, links, contact, locale, announcement, whatsapp, languages, overlay = false, search, bar, lang }: Props) {
  const t = translator(lang);
  const current = languages.find((l) => l.current);
  const [scrolled, setScrolled] = React.useState(false);
  const [menu, setMenu] = React.useState('');
  const [sheet, setSheet] = React.useState(false);

  React.useEffect(() => {
    const onScroll = () => setScrolled(scrollY > (overlay ? 40 : 4));
    onScroll();
    addEventListener('scroll', onScroll, { passive: true });
    return () => removeEventListener('scroll', onScroll);
  }, [overlay]);

  // A closed announcement stays closed for this visit only (sessionStorage): it is back
  // the next time the site is opened, or sooner if the text changes.
  const noticeKey = announcement ? `hq-notice:${announcement.text}` : '';
  const [noticeClosed, setNoticeClosed] = React.useState(false);
  React.useEffect(() => {
    try {
      setNoticeClosed(!!noticeKey && sessionStorage.getItem(noticeKey) === '1');
    } catch {
      /* storage blocked: show it */
    }
  }, [noticeKey]);
  const closeNotice = () => {
    setNoticeClosed(true);
    try {
      sessionStorage.setItem(noticeKey, '1');
    } catch {
      /* closed for this page view only */
    }
  };
  const notice = announcement && !noticeClosed ? announcement : null;

  // Hidden while the page's own (hero) search is on screen.
  const [heroSearch, setHeroSearch] = React.useState(false);
  React.useEffect(() => {
    const hero = document.querySelector('[data-hero-search]');
    if (!hero) return;
    const io = new IntersectionObserver(([e]) => setHeroSearch(e.isIntersecting), { rootMargin: `-${76 + (notice ? ANNOUNCEMENT_HEIGHT : 0)}px 0px 0px 0px` });
    io.observe(hero);
    return () => io.disconnect();
  }, [notice]);

  // An open menu turns the header white, so the panel hangs from a white bar. It turns
  // white at once but goes clear only after a moment: moving between menus closes one
  // before opening the next, which would otherwise flash.
  const [menuShown, setMenuShown] = React.useState(false);
  React.useEffect(() => {
    if (menu) return setMenuShown(true);
    const t = setTimeout(() => setMenuShown(false), 250);
    return () => clearTimeout(t);
  }, [menu]);
  const clear = overlay && !scrolled && !sheet && !menuShown;
  const trigger = cn(
    navigationMenuTriggerStyle(),
    'h-9 bg-transparent px-3 text-[15px] font-medium hover:bg-foreground/5 focus:bg-transparent data-open:bg-foreground/5 group-data-[clear=true]/h:text-white group-data-[clear=true]/h:hover:bg-white/10',
  );

  // Everything placed below the header shifts down by the bar's height.
  const offset = { '--notice-h': `${notice ? ANNOUNCEMENT_HEIGHT : 0}px` } as React.CSSProperties;

  return (
    <div className="contents" style={offset}>
    <header
      data-clear={clear}
      className={cn(
        'group/h fixed inset-x-0 top-0 z-50 transition-[background-color,box-shadow,color] duration-200',
        clear ? 'bg-transparent text-white' : 'bg-background text-foreground',
        scrolled && 'shadow-[0_1px_0_rgb(27_23_18/0.06),0_6px_18px_rgb(27_23_18/0.06)]',
      )}
    >
      {notice && <AnnouncementBar text={notice.text} href={notice.href} onClose={closeNotice} labels={{ region: t('Announcement'), close: t('Close announcement') }} />}
      {overlay && (
        <div
          aria-hidden="true"
          className={cn('pointer-events-none absolute inset-x-0 top-0 -z-10 h-[260%] bg-gradient-to-b from-black/55 to-transparent transition-opacity', clear ? 'opacity-100' : 'opacity-0')}
        />
      )}
      <div className="wrap flex h-16 items-center gap-6 lg:h-[76px]">
        <a href={home} className="-ml-1 flex shrink-0 items-center rounded-md p-1" aria-label={t('{brand} home', { brand })}>
          {logo ? (
            <img src={logo} alt="" className="h-9 w-auto" />
          ) : (
            <span className="font-display text-[22px] leading-none font-extrabold tracking-[-0.01em]" aria-hidden="true">
              {wordmark(brand)}
            </span>
          )}
        </a>


        {bar && (
          <div
            className={cn(
              'mx-auto hidden w-full max-w-[600px] min-w-0 transition-[opacity,transform] duration-200 lg:block',
              heroSearch && 'pointer-events-none translate-y-1 opacity-0',
            )}
            aria-hidden={heroSearch || undefined}
            inert={heroSearch || undefined}
          >
            {bar}
          </div>
        )}

        <div className="ml-auto flex shrink-0 items-center gap-1">
          {languages.length > 1 ? (
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger
                className="group flex h-11 items-center gap-2 rounded-xl px-3 text-[15px] font-medium transition-colors outline-none hover:bg-foreground/5 focus-visible:ring-3 focus-visible:ring-ring/50 group-data-[clear=true]/h:hover:bg-white/10 max-md:hidden"
                aria-label={t('Language: {name}', { name: nativeName(current?.code ?? languages[0].code) })}
              >
                <Flag lang={current?.code ?? languages[0].code} />
                <span>{nativeName(current?.code ?? languages[0].code)}</span>
                <ChevronDownIcon className="size-4 transition-transform group-data-[state=open]:rotate-180" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" sideOffset={6} className={cn('rounded-xl p-1.5', languages.length > 2 ? 'grid w-[22rem] grid-cols-2 gap-x-1' : 'min-w-48')}>
                {languages.map((l) => (
                  <DropdownMenuItem key={l.code} asChild className="gap-3 rounded-lg px-3 py-3 text-[16px]">
                    <a href={l.href} lang={l.code} hrefLang={l.code} aria-current={l.current ? 'true' : undefined} className={cn(l.current && 'bg-accent font-semibold')}>
                      <Flag lang={l.code} />
                      {nativeName(l.code)}
                    </a>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : whatsapp ? null : (
            <span className={cn(util, 'cursor-default hover:bg-transparent max-md:hidden')} title={t('Prices are shown in this currency')}>
              <PikaIcon icon={GlobeIcon} size={24} strokeWidth={1.6} />
              <span>{locale}</span>
            </span>
          )}
          {whatsapp && <ChatPill href={whatsapp} eyebrow={t('Questions about a trip?')} label={t('Chat on WhatsApp')} className="mr-1" />}

          <a href={contact.href} className={util} aria-current={contact.current ? 'page' : undefined}>
            <PikaIcon icon={ChatIcon} size={24} strokeWidth={1.6} />
            <span className="max-md:sr-only">{contact.label}</span>
          </a>

          <Sheet open={sheet} onOpenChange={setSheet}>
            <SheetTrigger className={cn(util, 'lg:hidden')}>
              <PikaIcon icon={BurgerMenuThreeIcon} size={24} strokeWidth={1.6} />
              <span className="max-md:sr-only">{t('Menu')}</span>
            </SheetTrigger>
            <SheetContent side="right" className="gap-0 overflow-y-auto p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-md">
              <SheetHeader className="border-b border-border px-5 py-4">
                <SheetTitle className="text-[20px] font-bold">{t('Menu')}</SheetTitle>
              </SheetHeader>
              <div className="flex flex-col px-5 py-5">
                {search && <div className="mb-3">{search}</div>}
                <Accordion type="single" collapsible defaultValue={menus[0]?.id}>
                  {menus.map((m) => (
                    <AccordionItem key={m.id} value={m.id}>
                      <AccordionTrigger className="py-4 text-[22px] font-bold tracking-tight hover:no-underline">{m.label}</AccordionTrigger>
                      <AccordionContent className="[&_a]:no-underline">
                        {m.layout === 'list' ? (
                          <ul className="flex flex-col pb-2">
                            {m.items.map((i) => (
                              <li key={i.href}>
                                <a href={i.href} className="flex items-center gap-3 rounded-xl py-2">
                                  <span className="block size-14 shrink-0 overflow-hidden rounded-lg bg-muted">
                                    {i.image && <img src={sized(i.image, 480)} alt="" loading="lazy" className="size-full object-cover" />}
                                  </span>
                                  <span className="min-w-0">
                                    <span className="line-clamp-1 text-[15px] font-semibold">{i.label}</span>
                                    {i.note && <span className="line-clamp-1 text-[13px] text-muted-foreground">{i.note}</span>}
                                  </span>
                                </a>
                              </li>
                            ))}
                          </ul>
                        ) : (
                        <ul className="grid grid-cols-2 gap-x-4 gap-y-4 pb-2">
                          {m.items.map((i) => (
                            <li key={i.href}>
                              <a href={i.href} className="block">
                                <span className="block aspect-[16/10] overflow-hidden rounded-xl bg-muted">
                                  {i.image && <img src={sized(i.image, 480)} alt="" loading="lazy" className="size-full object-cover" />}
                                </span>
                                <span className="mt-1.5 block text-[15px] font-semibold">{i.label}</span>
                                {i.note && <span className="block text-[13px] text-muted-foreground">{i.note}</span>}
                              </a>
                            </li>
                          ))}
                        </ul>
                        )}
                        <a href={m.all.href} className={cn(buttonVariants({ variant: 'outline' }), 'mt-4 h-11 w-full rounded-full text-[15px]')}>
                          {m.all.label}
                        </a>
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
                {[...links, contact].map((l) => (
                  <a key={l.href} href={l.href} className="border-b border-border py-4 text-[22px] font-bold tracking-tight">
                    {l.label}
                  </a>
                ))}
                {languages.length > 1 && (
                  <div className="pt-6">
                    <p className="text-[14px] font-medium text-muted-foreground">{t('Language')}</p>
                    <ul className="mt-2 grid grid-cols-2 gap-1">
                      {languages.map((l) => (
                        <li key={l.code}>
                          <a href={l.href} lang={l.code} hrefLang={l.code} aria-current={l.current ? 'true' : undefined} className={cn('flex items-center gap-3 rounded-lg px-3 py-3 text-[16px]', l.current ? 'bg-muted font-semibold' : 'hover:bg-muted')}>
                            <Flag lang={l.code} />
                            {nativeName(l.code)}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                <p className="pt-4 text-[14px] text-muted-foreground">{t('Prices in {currency}', { currency: locale.split('/')[1] })}</p>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
    {!overlay && <div className="h-[calc(4rem+var(--notice-h))] lg:h-[calc(76px+var(--notice-h))]" aria-hidden="true" />}
    {/* Second row: the menus. Not pinned, it scrolls away with the page. */}
    <div
      data-clear={clear}
      className={cn(
        'group/h relative z-40 transition-colors duration-200 max-lg:hidden',
        overlay && 'absolute inset-x-0 top-[calc(76px+var(--notice-h))]',
        clear ? 'text-white' : 'border-b border-line bg-background text-foreground',
      )}
    >
      <div className="wrap flex h-12 items-center">
            <NavigationMenu
              value={menu}
              onValueChange={setMenu}
              // static: the panel spans the whole row below the menus, not just the menu.
              className="static -ml-3 max-w-none flex-none"
              viewportClassName="right-0"
              // A sheet across the page: no zoom, just a short fade.
              panelClassName="mt-0 md:!w-full rounded-none rounded-b-3xl border-t border-line shadow-[0_24px_40px_-24px_rgb(27_23_18/0.25)] ring-0 data-open:zoom-in-100! data-closed:zoom-out-100! data-open:fade-in-0 data-closed:fade-out-0 duration-150"
              aria-label={t('Main')}
            >
              <NavigationMenuList className="gap-1">
                {menus.map((m) => (
                  <NavigationMenuItem key={m.id} value={m.id}>
                    <NavigationMenuTrigger className={trigger}>{m.label}</NavigationMenuTrigger>
                    <NavigationMenuContent className="p-0 md:!w-full data-[motion]:slide-in-from-left-0! data-[motion]:slide-in-from-right-0! data-[motion]:slide-out-to-left-0! data-[motion]:slide-out-to-right-0!">
                      <div className="wrap grid grid-cols-[240px_1fr] gap-10 py-8 xl:grid-cols-[280px_1fr]">
                        <div className="flex flex-col">
                          <p className="text-[26px] leading-tight font-bold tracking-tight">{m.label}</p>
                          <p className="mt-2 text-[15px] text-muted-foreground">{m.lede}</p>
                          <NavigationMenuLink
                            href={m.all.href}
                            className="mt-auto flex-row items-center gap-2 p-0 pt-6 text-[15px] font-semibold hover:bg-transparent focus:bg-transparent"
                          >
                            <span className="underline decoration-brand decoration-2 underline-offset-[6px]">{m.all.label}</span>
                            <PikaIcon icon={ArrowRightIcon} size={16} />
                          </NavigationMenuLink>
                        </div>
                        {m.layout === 'list' ? (
                          <ul className="grid max-h-[min(62vh,520px)] grid-cols-2 content-start gap-x-4 gap-y-1 overflow-y-auto xl:grid-cols-3">
                            {m.items.map((i) => (
                              <li key={i.href}>
                                <NavigationMenuLink href={i.href} className="group/i flex-row items-center gap-3 rounded-xl p-2 hover:bg-muted focus:bg-muted">
                                  <span className="block size-14 shrink-0 overflow-hidden rounded-lg bg-muted">
                                    {i.image && <img src={sized(i.image, 480)} alt="" loading="lazy" className="size-full object-cover" />}
                                  </span>
                                  <span className="min-w-0">
                                    <span className="line-clamp-1 text-[15px] font-semibold">{i.label}</span>
                                    {i.note && <span className="line-clamp-1 text-[13px] text-muted-foreground">{i.note}</span>}
                                  </span>
                                </NavigationMenuLink>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <ul className="grid grid-cols-4 gap-5 xl:grid-cols-5">
                            {m.items.slice(0, 10).map((i) => (
                              <li key={i.href}>
                                <NavigationMenuLink href={i.href} className="group/i block gap-0 rounded-xl p-0 hover:bg-transparent focus:bg-transparent">
                                  <span className="block aspect-[16/10] overflow-hidden rounded-xl bg-muted">
                                    {i.image && <img src={sized(i.image, 480)} alt="" loading="lazy" className="size-full object-cover transition-transform duration-500 group-hover/i:scale-105" />}
                                  </span>
                                  <span className="mt-2 block text-[15px] font-semibold group-hover/i:underline">{i.label}</span>
                                  {i.note && <span className="block text-[13px] text-muted-foreground">{i.note}</span>}
                                </NavigationMenuLink>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </NavigationMenuContent>
                  </NavigationMenuItem>
                ))}
                {links.map((l) => (
                  <NavigationMenuItem key={l.href}>
                    <NavigationMenuLink href={l.href} aria-current={l.current ? 'page' : undefined} className={trigger}>
                      {l.label}
                    </NavigationMenuLink>
                  </NavigationMenuItem>
                ))}
              </NavigationMenuList>
            </NavigationMenu>
      </div>
    </div>
    </div>
  );
}
