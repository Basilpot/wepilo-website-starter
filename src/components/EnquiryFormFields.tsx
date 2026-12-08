import * as React from 'react';
import { translator } from '@/lib/i18n';
import { cn } from 'cn';
import { PikaIcon } from '@pikaicons/react';
import { CheckTickCircleIcon } from '@pikaicons/core-free';
import FieldSelect, { type Option } from '@/components/FieldSelect';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { addons, addonsLine, usePickedAddons } from '@/lib/enquiry-addons';
import { XIcon } from '@/components/ui/pika';

/**
 * The enquiry form (shadcn fields). It is a real POST form to /api/enquire, so it works
 * without JavaScript (the server redirects back with ?{id}=sent|error); with JavaScript
 * it sends in place, checks fields first and shows a thank-you instead of the form.
 */
type Props = {
  id: string;
  trip?: string | null;
  dates?: Option[];
  date?: string | null;
  travellers?: number | null;
  /** ?{id}=sent|error from a no-JavaScript post. */
  result?: string | null;
  submitLabel?: string;
  /** Starting text for the message (e.g. a product the visitor wants to add). */
  message?: string | null;
  /** Page language, for the form's own words. */
  lang?: string;
};

type Errors = Partial<Record<'name' | 'email' | 'message' | 'form', string>>;

const field = 'h-12 rounded-xl bg-background px-4 text-[16px] md:text-[16px]';
const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);

export default function EnquiryFormFields({ id, trip, dates = [], date, travellers, result, submitLabel, message, lang }: Props) {
  const t = translator(lang);
  submitLabel ??= t('Send enquiry');
  const [state, setState] = React.useState<'idle' | 'sending' | 'sent'>(result === 'sent' ? 'sent' : 'idle');
  const [errors, setErrors] = React.useState<Errors>(result === 'error' ? { form: t('Sorry, that didn’t go through. Please check the form and try again.') } : {});
  const [who, setWho] = React.useState<{ name: string; email: string } | null>(null);
  const f = (k: string) => `${id}-${k}`;
  const picked = usePickedAddons();

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const name = String(data.get('name') ?? '').trim();
    const email = String(data.get('email') ?? '').trim();
    const message = String(data.get('message') ?? '').trim();
    const next: Errors = {};
    if (!name) next.name = t('Please tell us your name.');
    if (!isEmail(email)) next.email = t('Please enter a valid email address.');
    if (!message && !picked.length) next.message = t('Please write a short message.');
    setErrors(next);
    if (Object.keys(next).length) {
      form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      return;
    }
    setState('sending');
    // Picked add-ons lead the message the agency receives.
    if (picked.length) data.set('message', [addonsLine(picked), message].filter(Boolean).join('\n\n'));
    try {
      const res = await fetch(form.action, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
      const body = (await res.json().catch(() => ({}))) as { message?: string };
      if (!res.ok) throw new Error(body.message ?? t('Something went wrong. Please try again.'));
      setWho({ name: name.split(' ')[0], email });
      addons.clear();
      setState('sent');
    } catch (err) {
      setErrors({ form: err instanceof Error ? err.message : t('Something went wrong. Please try again.') });
      setState('idle');
    }
  };

  if (state === 'sent') {
    return (
      <div role="status" className="flex gap-4 rounded-2xl bg-[oklch(96%_0.04_155)] p-6">
        <PikaIcon icon={CheckTickCircleIcon} size={28} className="shrink-0 text-[oklch(50%_0.14_155)]" />
        <div>
          <p className="text-[18px] font-semibold">{who ? t('Thank you, {name}. Your message is on its way.', { name: who.name }) : t('Thank you. Your message is on its way.')}</p>
          <p className="mt-1 text-[16px] text-ink-2">
            {who ? (
              <>
                {t('A real person on our team will reply to')} <span className="font-medium text-ink">{who.email}</span>{t(', usually within a day.')}
              </>
            ) : (
              t('A real person on our team will reply by email, usually within a day.')
            )}
          </p>
          <button type="button" onClick={() => setState('idle')} className="mt-3 text-[15px] font-semibold underline underline-offset-4">
            {t('Send another message')}
          </button>
        </div>
      </div>
    );
  }

  const err = (k: keyof Errors) =>
    errors[k] ? (
      <p id={f(`${k}-error`)} className="mt-1.5 text-[14px] font-medium text-destructive">
        {errors[k]}
      </p>
    ) : null;
  const invalid = (k: keyof Errors) => ({ 'aria-invalid': !!errors[k] || undefined, 'aria-describedby': errors[k] ? f(`${k}-error`) : undefined });

  return (
    <form method="post" action="/api/enquire" onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
      {trip && <input type="hidden" name="trip" value={trip} />}
      <input type="hidden" name="form" value={id} />
      {/* Bots fill every field; people never see this one. */}
      <div hidden aria-hidden="true">
        <label>
          {t('Leave this empty')} <input type="text" name="_hp" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div>
        <Label htmlFor={f('name')} className="mb-1.5 text-[15px] font-semibold">{t('Name')}</Label>
        <Input id={f('name')} name="name" required maxLength={120} autoComplete="name" className={field} {...invalid('name')} />
        {err('name')}
      </div>
      <div>
        <Label htmlFor={f('email')} className="mb-1.5 text-[15px] font-semibold">{t('Email')}</Label>
        <Input id={f('email')} name="email" type="email" required maxLength={254} autoComplete="email" className={field} {...invalid('email')} />
        {err('email')}
      </div>
      <div>
        <Label htmlFor={f('phone')} className="mb-1.5 text-[15px] font-semibold">
          {t('Phone or WhatsApp')} <span className="font-normal text-ink-2">{t('(optional)')}</span>
        </Label>
        <Input id={f('phone')} name="phone" type="tel" maxLength={40} autoComplete="tel" className={field} />
      </div>
      {trip && (
        <div>
          <Label htmlFor={f('travellers')} className="mb-1.5 text-[15px] font-semibold">{t('Travellers')}</Label>
          <Input id={f('travellers')} name="travellers" type="number" min={1} max={99} defaultValue={travellers ?? undefined} placeholder="2" className={field} />
        </div>
      )}
      {trip && dates.length > 0 && (
        <div className="sm:col-span-2">
          <Label htmlFor={f('date')} className="mb-1.5 text-[15px] font-semibold">{t('Departure date')}</Label>
          <FieldSelect
            id={f('date')}
            name="departureDate"
            options={dates}
            emptyLabel={t('Flexible / not sure yet')}
            defaultValue={date ?? ''}
            searchable={dates.length > 8}
            searchLabel={t('Search dates')}
            emptyText={t('Nothing matches.')}
            triggerClassName="h-12 w-full rounded-xl border-input bg-background px-4 text-[16px] [&>span:last-of-type]:flex-1"
          />
        </div>
      )}
      <div className="sm:col-span-2">
        {picked.length > 0 && (
          <div className="mb-4">
            <p className="mb-1.5 text-[15px] font-semibold">{t('Add-ons')}</p>
            <ul className="flex flex-wrap gap-2">
              {picked.map((name) => (
                <li key={name} className="inline-flex items-center gap-1 rounded-full bg-wash py-1 pr-1 pl-3 text-[14px] font-medium">
                  {name}
                  <button type="button" onClick={() => addons.remove(name)} aria-label={t('Remove {name}', { name })} className="grid size-6 place-items-center rounded-full text-ink-2 hover:bg-black/5 hover:text-ink">
                    <XIcon className="size-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        <Label htmlFor={f('message')} className="mb-1.5 text-[15px] font-semibold">{t('Message')}{picked.length > 0 && <span className="font-normal text-ink-2"> {t('(optional)')}</span>}</Label>
        <Textarea
          id={f('message')}
          name="message"
          required={!picked.length}
          maxLength={5000}
          rows={5}
          defaultValue={message ?? undefined}
          placeholder={trip ? t('Your dates, how fit you feel, anything you’d like to know…') : t('How can we help?')}
          className="min-h-32 rounded-xl bg-background px-4 py-3 text-[16px] md:text-[16px]"
          {...invalid('message')}
        />
        {err('message')}
        <p className="mt-2 text-[14px] text-ink-2">
          <span className="mr-1 text-destructive" aria-hidden="true">*</span>{t('We only use your details to answer you.')}
        </p>
      </div>

      <div className="sm:col-span-2">
        <Button type="submit" disabled={state === 'sending'} className="h-12 rounded-full px-7 text-[16px] font-semibold">
          {state === 'sending' ? t('Sending…') : submitLabel}
        </Button>
      </div>
      {errors.form && (
        <p role="alert" className={cn('rounded-xl bg-destructive/8 px-4 py-3 text-[15px] font-medium text-destructive sm:col-span-2')}>
          {errors.form}
        </p>
      )}
    </form>
  );
}
