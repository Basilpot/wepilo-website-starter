import * as React from 'react';
import { sized } from '@/lib/images';
import { plural, translator } from '@/lib/i18n';
import { cn } from 'cn';
import { Button, buttonVariants } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { ChevronDownIcon } from '@/components/ui/pika';
import { chip, chipOn } from './explore/chip';

/**
 * The homepage's upcoming departures: month chips and a trip menu to narrow them, then one
 * row per date with seats left, price and a link to ask about that date. Wepilo takes no
 * bookings, so "Ask about this date" opens the trip's enquiry form with the date filled in.
 */
export type DepartureRow = {
  id: number;
  start: string;
  end: string | null;
  price: string | null;
  seats: number;
  status: 'OPEN' | 'FULL' | 'DELAYED';
  trip: { id: number; title: string; url: string; image: string | null; duration: string | null };
};

type Props = { title: string; subtitle?: string | null; departures: DepartureRow[]; lang: string; perPage?: number };

const ALL = '';

export default function DepartureList({ title, subtitle, departures, lang, perPage = 8 }: Props) {
  const t = translator(lang);
  const [month, setMonth] = React.useState(ALL);
  const [trip, setTrip] = React.useState(ALL);
  const [shown, setShown] = React.useState(perPage);

  const fmt = React.useMemo(() => {
    const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(lang, { timeZone: 'UTC', ...o });
    return { month: f({ month: 'short', year: 'numeric' }), monthOnly: f({ month: 'short' }), monthShort: f({ month: 'short' }), weekday: f({ weekday: 'short' }), day: f({ day: 'numeric' }), short: f({ day: 'numeric', month: 'short' }) };
  }, [lang]);
  const date = (iso: string) => new Date(iso + 'T00:00:00Z');

  const months = [...new Set(departures.map((d) => d.start.slice(0, 7)))];
  const trips = [...new Map(departures.map((d) => [String(d.trip.id), d.trip.title])).entries()].sort((a, b) => a[1].localeCompare(b[1]));
  const list = departures.filter((d) => (month === ALL || d.start.startsWith(month)) && (trip === ALL || String(d.trip.id) === trip));
  const tripLabel = trips.find(([id]) => id === trip)?.[1];
  const reset = () => setShown(perPage);

  return (
    <section className="wrap mt-14 md:mt-20" aria-labelledby="departures-title">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="departures-title" className="text-[26px] leading-tight md:text-[32px]">{title}</h2>
          {subtitle && <p className="mt-1.5 text-[16px] text-muted-foreground">{subtitle}</p>}
        </div>
        {trips.length > 1 && (
          <DropdownMenu>
            <DropdownMenuTrigger className={cn(chip, trip !== ALL && chipOn, 'max-w-[280px]')}>
              <span className="truncate">{tripLabel ?? t('All trips')}</span>
              <ChevronDownIcon className="size-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="max-h-80 min-w-64 rounded-2xl p-1.5">
              <DropdownMenuRadioGroup value={trip} onValueChange={(v) => { setTrip(v); reset(); }}>
                <DropdownMenuRadioItem value={ALL} className="rounded-xl py-2 text-[15px]">{t('All trips')}</DropdownMenuRadioItem>
                {trips.map(([id, name]) => (
                  <DropdownMenuRadioItem key={id} value={id} className="rounded-xl py-2 text-[15px]">{name}</DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      {months.length > 1 && (
        <div role="group" aria-label={t('Month')} className="no-scrollbar -mx-5 mt-5 flex gap-2 overflow-x-auto px-5 py-1 md:mx-0 md:px-0">
          {[ALL, ...months].map((m, i) => (
            <button key={m || 'all'} type="button" aria-pressed={month === m} onClick={() => { setMonth(m); reset(); }} className={cn(chip, month === m && chipOn)}>
              {m === ALL ? t('All dates') : (i === 1 || m.endsWith('-01') ? fmt.month : fmt.monthOnly).format(date(m + '-01'))}
            </button>
          ))}
        </div>
      )}

      <ul className="mt-5 divide-y divide-line overflow-hidden rounded-3xl border border-line bg-background">
        {list.slice(0, shown).map((d) => {
          const full = d.status === 'FULL' || d.seats <= 0;
          const few = !full && d.seats <= 3;
          const ask = `${d.trip.url}?date=${d.start}#enquire`;
          return (
            <li key={d.id} className="grid grid-cols-[64px_minmax(0,1fr)] items-center gap-x-4 gap-y-3 p-4 md:grid-cols-[72px_minmax(0,1fr)_auto_auto] md:gap-x-6 md:px-6">
              <div className="flex flex-col items-center rounded-2xl bg-muted py-2 text-center leading-none">
                <span className="text-[12px] font-semibold tracking-wide text-brand uppercase">{fmt.monthShort.format(date(d.start))}</span>
                <span className="mt-1 font-display text-[26px] font-bold">{fmt.day.format(date(d.start))}</span>
                <span className="mt-1 text-[12px] text-muted-foreground">{fmt.weekday.format(date(d.start))}</span>
              </div>
              <a href={d.trip.url} className="group flex min-w-0 items-center gap-3">
                {d.trip.image && <img src={sized(d.trip.image, 320)} alt="" loading="lazy" className="size-14 shrink-0 rounded-xl object-cover max-sm:hidden" />}
                <span className="min-w-0">
                  <span className="line-clamp-1 text-[17px] font-semibold group-hover:underline">{d.trip.title}</span>
                  <span className="mt-0.5 block text-[14px] text-muted-foreground">
                    {[d.trip.duration, d.end && `${fmt.short.format(date(d.start))} – ${fmt.short.format(date(d.end))}`].filter(Boolean).join(' · ')}
                  </span>
                </span>
              </a>
              <div className="col-start-2 flex flex-wrap items-center gap-x-4 gap-y-1 md:col-start-auto md:flex-col md:items-end md:gap-1">
                {d.price && <span className="text-[17px] font-semibold">{d.price}</span>}
                <span className={cn('text-[14px] font-medium', full ? 'text-muted-foreground' : few ? 'text-[oklch(0.55_0.15_55)]' : 'text-[oklch(0.5_0.13_150)]')}>
                  {full ? t('Full') : few ? plural(t, d.seats, 'Only {n} seat left', 'Only {n} seats left') : plural(t, d.seats, '{n} seat left', '{n} seats left')}
                  {d.status === 'DELAYED' && ` · ${t('date may change')}`}
                </span>
              </div>
              <div className="col-start-2 md:col-start-auto">
                {full ? (
                  <a href={d.trip.url} className={cn(buttonVariants({ variant: 'outline' }), 'h-10 rounded-full px-4 text-[15px]')}>{t('Other dates')}</a>
                ) : (
                  <a href={ask} className={cn(buttonVariants({ variant: 'outline' }), 'h-10 rounded-full border-brand px-4 text-[15px] text-brand hover:bg-brand/5')}>{t('Ask about this date')}</a>
                )}
              </div>
            </li>
          );
        })}
        {!list.length && <li className="p-6 text-center text-muted-foreground">{t('No departures match. Try another month or trip.')}</li>}
      </ul>

      {list.length > shown && (
        <div className="mt-6 flex justify-center">
          <Button type="button" variant="outline" className="h-11 rounded-full border-brand px-6 text-[15px] text-brand hover:bg-brand/5" onClick={() => setShown((n) => n + perPage)}>
            {t('Show more dates ({n})', { n: list.length - shown })}
          </Button>
        </div>
      )}
    </section>
  );
}
