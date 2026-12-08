import * as React from 'react';
import { translator } from '@/lib/i18n';
import EnquiryFormFields from '@/components/EnquiryFormFields';
import { addons } from '@/lib/enquiry-addons';
import { flyGift } from '@/lib/gift-fly';
import type { Option } from '@/components/FieldSelect';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from '@/components/ui/drawer';

/** True below the lg breakpoint, where the panel is a bottom drawer. */
function useSmall() {
  const [small, setSmall] = React.useState(false);
  React.useEffect(() => {
    const mq = matchMedia('(max-width: 1023px)');
    const on = () => setSmall(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return small;
}

/**
 * The trip enquiry in a side panel (shadcn Sheet, half the screen) or, on small screens, a
 * bottom Drawer. It opens from any link or button with
 * `data-enquire` (optional data-date, data-travellers), or from an
 * `enquiry:open` event. Those links still lead to the form on the page without JavaScript.
 * Sending goes to /api/enquire, which emails the agency. A link with data-addon instead
 * adds (or, clicked again, removes) that add-on for the enquiry, with a gift animation.
 */
type Prefill = { date?: string | null; travellers?: number | null; message?: string | null };
type Props = { trip: string; dates: Option[]; travellers?: number | null; lang?: string };

export function openEnquiry(detail: Prefill = {}) {
  dispatchEvent(new CustomEvent<Prefill>('enquiry:open', { detail }));
}

export default function EnquirySheet({ trip, dates, travellers, lang }: Props) {
  const t = translator(lang);
  const [open, setOpen] = React.useState(false);
  const [prefill, setPrefill] = React.useState<Prefill>({});
  // A new key each time it opens, so the fields start from this opening's prefill.
  const [key, setKey] = React.useState(0);

  React.useEffect(() => {
    const show = (p: Prefill) => {
      // Opened without a date or group size (e.g. from the top bar): use what the price card has picked.
      const card = document.querySelector<HTMLFormElement>('form[data-booking]');
      if (card) {
        const f = new FormData(card);
        p = { ...p, date: p.date ?? (String(f.get('date') ?? '') || null), travellers: p.travellers ?? (Number(f.get('travellers')) || null) };
      }
      setPrefill(p);
      setKey((k) => k + 1);
      setOpen(true);
    };
    const onEvent = (e: Event) => show((e as CustomEvent<Prefill>).detail ?? {});
    const onClick = (e: MouseEvent) => {
      const el = (e.target as Element | null)?.closest<HTMLElement>('[data-enquire]');
      if (!el || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      const { date, travellers: t, addon } = el.dataset;
      // An add-on goes into the enquiry quietly; the form lists it when it opens.
      if (addon) {
        if (addons.has(addon)) addons.remove(addon);
        else {
          addons.add(addon);
          flyGift(el);
        }
        return;
      }
      show({ date: date || null, travellers: t ? Number(t) : null });
    };
    addEventListener('enquiry:open', onEvent);
    document.addEventListener('click', onClick);
    return () => {
      removeEventListener('enquiry:open', onEvent);
      document.removeEventListener('click', onClick);
    };
  }, []);

  const small = useSmall();
  const intro = `${trip}. ${t('Tell us your dates and group; a real person replies by email with availability and the full price, usually within a day.')}`;
  const fields = (
    <EnquiryFormFields
      key={key}
      id="sheet"
      trip={trip}
      dates={dates}
      date={prefill.date ?? null}
      travellers={prefill.travellers ?? travellers ?? null}
      message={prefill.message ?? null}
      lang={lang}
    />
  );

  if (small) {
    return (
      <Drawer open={open} onOpenChange={setOpen}>
        <DrawerContent className="max-h-[92dvh]">
          <DrawerHeader className="border-b border-line px-5 pt-2 pb-4 group-data-[vaul-drawer-direction=bottom]/drawer-content:text-left">
            <DrawerTitle className="font-display text-[22px] leading-tight font-bold">{t('Make an enquiry')}</DrawerTitle>
            <DrawerDescription className="text-[15px] text-ink-2">{intro}</DrawerDescription>
          </DrawerHeader>
          <div className="overflow-y-auto px-5 pt-5 pb-8">{fields}</div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent side="right" className="gap-0 overflow-y-auto p-0 data-[side=right]:w-1/2 data-[side=right]:sm:max-w-none">
        <SheetHeader className="border-b border-line px-10 py-8">
          <SheetTitle className="font-display text-[28px] leading-tight font-bold">{t('Make an enquiry')}</SheetTitle>
          <SheetDescription className="max-w-[60ch] text-[16px] text-ink-2">{intro}</SheetDescription>
        </SheetHeader>
        <div className="max-w-[720px] px-10 py-8">{fields}</div>
      </SheetContent>
    </Sheet>
  );
}
