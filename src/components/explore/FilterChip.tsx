import * as React from 'react';
import { useT } from '@/lib/i18n-react';
import { PikaIcon } from '@pikaicons/react';
import { ChevronDownIcon } from '@pikaicons/core-free';
import { cn } from 'cn';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { isActive, type Facet } from '@/lib/facets';
import { chip, chipOn, chipOpen } from './chip';
import FacetCheckboxes from './FacetCheckboxes';
import FacetRange from './FacetRange';

/**
 * One filter as a pill with a popover (shadcn Popover). Checkboxes apply as you tick them;
 * a range applies with its button or Enter.
 */
type Props = {
  facet: Facet;
  value: string[];
  onApply: (value: string[]) => void;
  counts?: Record<string, number>;
};

export default function FilterChip({ facet, value, onApply, counts }: Props) {
  const t = useT();
  const [open, setOpen] = React.useState(false);
  const [draft, setDraft] = React.useState(value);
  React.useEffect(() => setDraft(value), [value, open]);

  const on = isActive(facet, { [facet.key]: value });
  const n = facet.kind === 'multi' ? value.length : 0;
  const apply = (v: string[]) => {
    setOpen(false);
    onApply(v);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger className={cn(chip, on && chipOn, open && chipOpen)}>
        {facet.label}
        {n > 1 && <span className="grid size-5 place-items-center rounded-full bg-brand text-[12px] text-white">{n}</span>}
        <PikaIcon icon={ChevronDownIcon} size={16} className={cn('transition-transform', open && 'rotate-180')} />
      </PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={8}
        className={cn(
          'max-h-[min(70vh,520px)] gap-0 overflow-y-auto rounded-2xl border-0 p-4 shadow-[0_12px_32px_-8px_rgb(27_23_18/0.25),0_2px_6px_rgb(27_23_18/0.06)] ring-1 ring-foreground/8',
          facet.kind === 'range' ? 'w-[min(92vw,420px)]' : 'w-auto min-w-64',
        )}
      >
        {facet.kind === 'multi' ? (
          <FacetCheckboxes facet={facet} value={value} counts={counts} onChange={(v) => onApply(v)} />
        ) : (
          <>
            <FacetRange facet={facet} value={draft} onChange={setDraft} onSubmit={() => apply(draft)} />
            <div className="mt-4 flex items-center justify-between gap-3">
              <button type="button" className="text-[15px] font-semibold underline underline-offset-4" onClick={() => apply([])}>
                {t('Clear')}
              </button>
              <Button type="button" className="h-10 rounded-full px-5 text-[15px]" onClick={() => apply(draft)}>
                {t('Apply')}
              </Button>
            </div>
          </>
        )}
      </PopoverContent>
    </Popover>
  );
}
