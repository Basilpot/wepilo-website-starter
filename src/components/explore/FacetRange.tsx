import * as React from 'react';
import { useLang, useT } from '@/lib/i18n-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { RangeFacet } from '@/lib/facets';

/** A range facet as two number inputs ("Min. price", "Max. price"), the data's range as placeholders. */
type Props = {
  facet: RangeFacet;
  /** [min, max]; '' when not set. */
  value: string[];
  onChange: (value: string[]) => void;
  /** Called on Enter, to apply without reaching for the button. */
  onSubmit?: () => void;
};

export default function FacetRange({ facet, value, onChange, onSubmit }: Props) {
  const t = useT();
  const lang = useLang();
  const id = React.useId();
  const [lo = '', hi = ''] = value;
  const field = (which: 'min' | 'max', v: string, placeholder: number) => (
    <div className="grid gap-1.5">
      <Label htmlFor={`${id}-${which}`} className="text-[14px] font-medium">
        {t(which === 'min' ? 'Min. {label}' : 'Max. {label}', { label: lang === 'de' ? facet.label : facet.label.toLowerCase() })}
      </Label>
      <div className="relative">
        {facet.prefix && <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[15px] text-muted-foreground">{facet.prefix}</span>}
        <Input
          id={`${id}-${which}`}
          type="number"
          inputMode="numeric"
          min={0}
          value={v}
          placeholder={String(placeholder)}
          onChange={(e) => onChange(which === 'min' ? [e.target.value, hi] : [lo, e.target.value])}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              onSubmit?.();
            }
          }}
          className="h-11 rounded-xl pl-7 text-[15px] [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
        />
      </div>
    </div>
  );

  return (
    <div className="grid grid-cols-2 gap-3">
      {field('min', lo, facet.min)}
      {field('max', hi, facet.max)}
    </div>
  );
}
