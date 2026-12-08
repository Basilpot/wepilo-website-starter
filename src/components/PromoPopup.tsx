import * as React from 'react';
import { sized } from '@/lib/images';
import { translator } from '@/lib/i18n';
import { cn } from 'cn';
import { buttonVariants } from '@/components/ui/button';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { XIcon } from '@/components/ui/pika';

/**
 * A near full-screen promotional popup (shadcn Dialog). The picture is the
 * only required part; small heading, heading, text, buttons (each its own link) and small
 * print sit on it, over a dark fade, when set. With text, buttons or small print, the picture sits on the left
 * and they sit on the right; with only a picture (and at most one link), the picture fills it. Opens `delaySeconds` after the visitor first scrolls a little; once closed it stays closed for
 * `showAgainAfterDays` (0 = once per visit). A new picture or heading shows it again.
 */
export type Popup = {
  image: string;
  eyebrow?: string | null;
  title?: string | null;
  text?: string | null;
  buttons: { label: string; href: string }[];
  note?: string | null;
  delaySeconds: number;
  showAgainAfterDays: number;
};

const KEY = 'hq-popup:';
const DAY = 86_400_000;

export default function PromoPopup({ popup, lang }: { popup: Popup; lang?: string }) {
  const t = translator(lang);
  const key = KEY + (popup.title || popup.image);
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    let seen = 0;
    try {
      seen = Number(localStorage.getItem(key)) || 0;
    } catch {
      /* storage blocked: show it */
    }
    const again = popup.showAgainAfterDays * DAY;
    if (seen && (again === 0 ? false : Date.now() - seen < again)) return;
    if (seen && again === 0 && sessionStorage.getItem(key)) return; // every visit, but once per visit
    // Wait until the visitor scrolls a little (a quarter of the screen), then the set delay.
    // A page too short to scroll starts the delay straight away.
    let t: ReturnType<typeof setTimeout> | undefined;
    const start = () => {
      if (t) return;
      removeEventListener('scroll', onScroll);
      t = setTimeout(() => setOpen(true), popup.delaySeconds * 1000);
    };
    const onScroll = () => {
      if (scrollY > innerHeight * 0.25) start();
    };
    if (document.documentElement.scrollHeight <= innerHeight * 1.25) start();
    else addEventListener('scroll', onScroll, { passive: true });
    return () => {
      removeEventListener('scroll', onScroll);
      clearTimeout(t);
    };
  }, [key, popup.delaySeconds, popup.showAgainAfterDays]);

  const remember = () => {
    try {
      localStorage.setItem(key, String(Date.now()));
      sessionStorage.setItem(key, '1');
    } catch {
      /* closed for this page view only */
    }
  };
  const close = (next: boolean) => {
    if (!next) remember();
    setOpen(next);
  };
  const external = (href: string) => /^https?:\/\//.test(href);

  const hasText = !!(popup.eyebrow || popup.title || popup.text);
  // Only the picture (and at most one link): it fills the whole popup, and the picture is the link.
  const pictureOnly = !hasText && !popup.note && popup.buttons.length <= 1;
  const pictureLink = pictureOnly ? (popup.buttons[0] ?? null) : null;
  const follow = () => {
    remember();
    setOpen(false);
  };
  const linkProps = (href: string) => ({ href, ...(external(href) ? { target: '_blank', rel: 'noopener' } : {}), onClick: follow });
  const label = popup.title || pictureLink?.label || t('Special offer');

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent
        showCloseButton={false}
        className={cn(
          // Almost full screen: a 16px (24px on wide screens) margin shows the page behind.
          'top-4! left-4! h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] max-w-none! translate-x-0! translate-y-0! overflow-hidden rounded-3xl! p-0! ring-0! sm:max-w-none! md:top-6! md:left-6! md:h-[calc(100dvh-3rem)] md:w-[calc(100vw-3rem)]',
          pictureOnly ? 'block! bg-ink' : 'grid! grid-rows-[minmax(180px,38%)_minmax(0,1fr)] gap-0! bg-background md:grid-cols-2 md:grid-rows-1',
        )}
      >
        <DialogTitle className="sr-only">{label}</DialogTitle>
        <DialogDescription className="sr-only">{popup.text || label}</DialogDescription>

        {pictureOnly ? (
          <>
            {pictureLink ? (
              <a {...linkProps(pictureLink.href)} className="absolute inset-0" aria-label={pictureLink.label}>
                <img src={sized(popup.image, 960)} alt="" className="size-full object-cover" />
              </a>
            ) : (
              <img src={sized(popup.image, 960)} alt="" className="absolute inset-0 size-full object-cover" />
            )}
            {pictureLink && (
              <>
                <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-[linear-gradient(to_top,rgb(0_0_0/0.5),transparent)]" />
                <div className="pointer-events-none absolute inset-x-0 bottom-10 flex justify-center px-6">
                  <a {...linkProps(pictureLink.href)} className={cn(buttonVariants({ variant: 'raised' }), 'pointer-events-auto h-12 rounded-full px-7 text-[16px] font-semibold text-ink')}>
                    {pictureLink.label}
                  </a>
                </div>
              </>
            )}
          </>
        ) : (
          <>
            <div className="relative min-h-0">
              <img src={sized(popup.image, 960)} alt="" className="absolute inset-0 size-full object-cover" />
            </div>
            <div className="flex min-h-0 flex-col overflow-y-auto px-6 py-8 md:px-14 md:py-12">
              <div className="my-auto w-full max-w-[520px] self-center text-center">
                {popup.eyebrow && <p className="text-[13px] font-semibold tracking-[0.16em] text-brand uppercase">{popup.eyebrow}</p>}
                {popup.title && <p aria-hidden="true" className="mt-3 font-display text-[30px] leading-[1.08] font-bold tracking-[-0.01em] text-balance md:text-[44px]">{popup.title}</p>}
                {popup.text && <p className="mt-4 text-[17px] leading-relaxed whitespace-pre-line text-muted-foreground">{popup.text}</p>}
                {popup.buttons.length > 0 && (
                  <div className="mt-8 flex flex-col gap-3">
                    {popup.buttons.map((b) => (
                      <a key={b.href + b.label} {...linkProps(b.href)} className={cn(buttonVariants(), 'h-12 w-full rounded-full px-6 text-[16px] font-semibold whitespace-normal')}>
                        {b.label}
                      </a>
                    ))}
                  </div>
                )}
                {popup.note && <p className="mt-6 text-[12px] leading-relaxed whitespace-pre-line text-muted-foreground">{popup.note}</p>}
              </div>
            </div>
          </>
        )}

        <DialogClose
          aria-label={t('Close')}
          className="absolute top-3 right-3 z-20 grid size-11 place-items-center rounded-full bg-white/95 text-ink shadow-[0_2px_10px_rgb(0_0_0/0.2)] transition-colors hover:bg-white md:top-5 md:right-5"
        >
          <XIcon className="size-5" />
        </DialogClose>
      </DialogContent>
    </Dialog>
  );
}
