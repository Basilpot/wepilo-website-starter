import { PikaIcon } from '@pikaicons/react';
import { plural, translator } from '@/lib/i18n';
import { openEnquiry } from './EnquirySheet';
import { CalendarIcon, ClockIcon, DownloadBarDownIcon, UserIcon } from '@pikaicons/core-free';
import { cn } from 'cn';
import FieldSelect, { type Option } from '@/components/FieldSelect';
import { buttonVariants } from '@/components/ui/button';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';

/**
 * The trip's sticky price card. Wepilo doesn't take bookings: "Check availability" is a
 * form: "Check availability" goes to the departures list, "Make an enquiry" opens the
 * enquiry panel with the choices filled in (without JavaScript, the form on the page).
 */
type Props = {
  lang?: string;
  action: string;
  price: string | null;
  maxPrice?: string | null;
  dates: Option[];
  date?: string | null;
  travellers?: number | null;
  maxTravellers?: number | null;
  /** Price per traveller by group size, e.g. [{ label: '2–5 travellers', price: '$1,390' }]. */
  tiers?: { label: string; price: string }[];
  /** Link to the printable version. */
  pdf?: string | null;
  duration?: string | null;
};

const field = 'h-12 w-full rounded-full border-0 bg-wash px-4 text-[16px] font-medium hover:bg-[#efe9de] [&>span:last-of-type]:flex-1';

export default function BookingCard({ action, price, maxPrice, dates, date, travellers, maxTravellers, tiers = [], pdf, duration, lang }: Props) {
  const t = translator(lang);
  const most = Math.min(Math.max(maxTravellers ?? 12, 1), 30);
  const people: Option[] = Array.from({ length: most }, (_, i) => ({ value: String(i + 1), label: plural(t, i + 1, '{n} traveller', '{n} travellers') }));

  return (
    <div className="rounded-3xl border border-line bg-card p-5 shadow-[0_10px_30px_-16px_rgb(27_23_18/0.25)]">
      {price ? (
        <p className="text-[15px] text-ink-2">
          {t('From')}
          <span className="mt-0.5 block text-ink">
            <span className="font-display text-[30px] font-bold tracking-tight">{price}</span>
            {maxPrice && <span className="text-[17px] font-semibold"> – {maxPrice}</span>}
            <span className="text-[16px]"> {t('per person')}</span>
          </span>
        </p>
      ) : (
        <p className="font-display text-[22px] font-bold">{t('Ask us for a price')}</p>
      )}
      {duration && (
        <p className="mt-1 inline-flex items-center gap-1.5 text-[15px] text-ink-2">
          <PikaIcon icon={ClockIcon} size={16} />
          {duration}
        </p>
      )}

      {tiers.length > 0 && (
        <Accordion type="single" collapsible className="mt-4 rounded-2xl bg-wash">
          <AccordionItem value="tiers" className="border-0">
            <AccordionTrigger className="px-4 py-3 text-[15px] font-semibold hover:no-underline">{t('Group size and price')}</AccordionTrigger>
            <AccordionContent className="px-4 pb-4 text-[15px]">
              <p className="flex justify-between text-[13px] text-ink-2">
                <span>{t('Travellers')}</span>
                <span>{t('Price per traveller')}</span>
              </p>
              <ul className="mt-1.5 grid gap-1.5">
                {tiers.map((t) => (
                  <li key={t.label} className="flex items-baseline gap-2">
                    <span>{t.label}</span>
                    <span aria-hidden="true" className="flex-1 border-b border-dashed border-ink/25" />
                    <span className="font-semibold tabular-nums">{t.price}</span>
                  </li>
                ))}
              </ul>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      )}

      {/* Without JavaScript this reopens the page at the enquiry form with the choices filled in. */}
      <form
        method="get"
        action={action}
        data-booking
        className="mt-4 grid gap-2.5"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          openEnquiry({ date: String(f.get('date') ?? '') || null, travellers: Number(f.get('travellers')) || null });
        }}
      >
        <FieldSelect
          name="travellers"
          ariaLabel={t('Travellers')}
          options={people}
          defaultValue={String(travellers && travellers <= most ? travellers : 2)}
          searchable={false}
          icon={<PikaIcon icon={UserIcon} size={20} />}
          triggerClassName={field}
        />
        {dates.length > 0 && (
          <FieldSelect
            name="date"
            ariaLabel={t('Date')}
            options={dates}
            emptyLabel={t('Any date')}
            defaultValue={date ?? ''}
            searchable={dates.length > 8}
            searchLabel={t('Search dates')}
            emptyText={t('Nothing matches.')}
            icon={<PikaIcon icon={CalendarIcon} size={20} />}
            triggerClassName={field}
          />
        )}
        {dates.length > 0 && (
          <a href="#dates" className={cn(buttonVariants(), 'h-12 w-full rounded-full text-[17px] font-semibold')}>
            {t('Check availability')}
          </a>
        )}
        {/* With dates, the enquiry button lives in the bar at the top (JumpBar); it picks up these choices. */}
        {dates.length === 0 && (
          <button type="submit" className={cn(buttonVariants(), 'h-12 w-full rounded-full text-[17px] font-semibold')}>
            {t('Make an enquiry')}
          </button>
        )}
      </form>

      <ul className="mt-5 grid gap-2 border-t border-line pt-4">
        <Point title={t('Nothing to pay to ask')} />
        <Point title={t('A real person replies within a day')} />
      </ul>

      {pdf && (
        <a href={pdf} target="_blank" rel="noopener" className="mt-4 flex items-center justify-center gap-2 text-[15px] font-semibold underline-offset-4 hover:underline">
          <PikaIcon icon={DownloadBarDownIcon} size={18} />
          {t('Download PDF')}
        </a>
      )}
    </div>
  );
}

function Point({ title }: { title: string }) {
  return (
    <li className="flex items-center gap-2.5 text-[15px] font-medium">
      <Tick />
      {title}
    </li>
  );
}

/** The tick from Pikaicons' check-tick-circle, without the circle. */
function Tick() {
  return (
    <svg viewBox="6 6 12 12" className="size-5 shrink-0 text-[oklch(55%_0.14_155)]" fill="none" aria-hidden="true">
      <path d="m8.5 12.513 2.341 2.338A15 15 0 0 1 15.4 9.915l.101-.069" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
