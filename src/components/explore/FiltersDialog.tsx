import * as React from 'react';
import { useT } from '@/lib/i18n-react';
import { PikaIcon } from '@pikaicons/react';
import { FilterHorizontalIcon } from '@pikaicons/core-free';
import { cn } from 'cn';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { activeCount, countMatches, optionCounts, type Facet, type FacetItem, type FacetState } from '@/lib/facets';
import { chip, chipOn } from './chip';
import FacetCheckboxes from './FacetCheckboxes';
import FacetRange from './FacetRange';

/**
 * Every filter in one dialog (shadcn Dialog + Accordion). Changes stay a draft until
 * "Show N results", which counts live from the same rules the server uses.
 */
type Props = {
  facets: Facet[];
  state: FacetState;
  items: FacetItem[];
  onApply: (state: FacetState) => void;
  /** e.g. n => `Show ${n} trips` */
  showLabel?: (n: number) => string;
};

export default function FiltersDialog({ facets, state, items, onApply, showLabel }: Props) {
  const t = useT();
  const show = showLabel ?? ((n: number) => t('Show {n} {noun}', { n, noun: n === 1 ? t('result') : t('results') }));
  const [open, setOpen] = React.useState(false);
  const [draft, setDraft] = React.useState(state);
  React.useEffect(() => {
    if (open) setDraft(state);
  }, [open, state]);

  const active = activeCount(facets, state);
  const total = countMatches(items, facets, draft);
  const set = (key: string, v: string[]) => setDraft((d) => ({ ...d, [key]: v }));

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className={cn(chip, active > 0 && chipOn)}>
        <PikaIcon icon={FilterHorizontalIcon} size={18} />
        {t('Filters')}
        {active > 0 && <span className="grid size-5 place-items-center rounded-full bg-brand text-[12px] text-white">{active}</span>}
      </DialogTrigger>
      <DialogContent className="flex max-h-[min(88vh,820px)] w-[calc(100%-2rem)] max-w-[640px] flex-col gap-0 overflow-hidden rounded-3xl p-0 sm:max-w-[640px]">
        <DialogHeader className="border-b border-border px-6 py-4">
          <DialogTitle className="text-center text-[18px] font-bold">{t('Filters')}</DialogTitle>
        </DialogHeader>
        <div className="flex-1 overflow-y-auto px-6 py-2">
          <Accordion type="multiple" defaultValue={facets.map((f) => f.key)}>
            {facets.map((f) => (
              <AccordionItem key={f.key} value={f.key} className="border-border">
                <AccordionTrigger className="py-5 text-[19px] font-bold tracking-tight hover:no-underline">{f.label}</AccordionTrigger>
                <AccordionContent className="pb-6">
                  {f.kind === 'multi' ? (
                    <FacetCheckboxes facet={f} value={draft[f.key] ?? []} counts={optionCounts(items, facets, draft, f.key)} onChange={(v) => set(f.key, v)} />
                  ) : (
                    <FacetRange facet={f} value={draft[f.key] ?? []} onChange={(v) => set(f.key, v)} />
                  )}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
        <DialogFooter className="m-0 flex-row items-center justify-between rounded-none border-t border-border bg-background px-6 py-4 sm:justify-between">
          <button type="button" className="text-[15px] font-semibold underline underline-offset-4" onClick={() => setDraft({})}>
            {t('Reset all')}
          </button>
          <Button
            type="button"
            disabled={total === 0}
            className="h-11 rounded-full px-6 text-[15px]"
            onClick={() => {
              setOpen(false);
              onApply(draft);
            }}
          >
            {total === 0 ? t('No matches') : show(total)}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
