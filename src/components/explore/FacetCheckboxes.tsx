import * as React from 'react';
import { useLang, useT } from '@/lib/i18n-react';
import { cn } from 'cn';
import { Checkbox } from '@/components/ui/checkbox';
import type { MultiFacet } from '@/lib/facets';

/**
 * A multi facet as a list of shadcn checkboxes, optionally grouped, each with how many
 * results it would give. Options past `facet.visible` hide behind "Show more".
 */
type Props = {
  facet: MultiFacet;
  value: string[];
  onChange: (value: string[]) => void;
  /** Results per option, given the other filters. Options with none are dimmed. */
  counts?: Record<string, number>;
  className?: string;
};

export default function FacetCheckboxes({ facet, value, onChange, counts, className }: Props) {
  const t = useT();
  const lang = useLang();
  const id = React.useId();
  const [all, setAll] = React.useState(false);
  const limit = facet.visible ?? Infinity;
  // Never hide a ticked option behind "Show more".
  const shown = all ? facet.options : facet.options.filter((o, i) => i < limit || value.includes(o.value));
  const groups = [...new Set(shown.map((o) => o.group ?? ''))];
  const toggle = (v: string, on: boolean) => onChange(on ? [...value, v] : value.filter((x) => x !== v));

  return (
    <div className={className}>
      {groups.map((g) => (
        <fieldset key={g} className="not-first:mt-3">
          {g && <legend className="mb-1 text-[12px] font-medium tracking-wide text-muted-foreground uppercase">{g}</legend>}
          <ul>
            {shown
              .filter((o) => (o.group ?? '') === g)
              .map((o) => {
                const checked = value.includes(o.value);
                const n = counts?.[o.value] ?? 0;
                const empty = counts && !n && !checked;
                return (
                  <li key={o.value}>
                    <label
                      htmlFor={`${id}-${o.value}`}
                      className={cn('flex cursor-pointer items-center gap-3 rounded-lg py-2 text-[15px] select-none', empty && 'cursor-default opacity-45')}
                    >
                      <Checkbox id={`${id}-${o.value}`} checked={checked} disabled={!!empty} onCheckedChange={(c) => toggle(o.value, c === true)} />
                      <span className="flex-1">{o.label}</span>
                      {counts && <span className="text-[13px] text-muted-foreground tabular-nums">{n}</span>}
                    </label>
                  </li>
                );
              })}
          </ul>
        </fieldset>
      ))}
      {facet.options.length > limit && (
        <button type="button" onClick={() => setAll(!all)} className="mt-2 text-[15px] font-semibold underline underline-offset-4">
          {all ? t('Show fewer') : t('Show more {label}', { label: lang === 'de' ? facet.label : facet.label.toLowerCase() })}
        </button>
      )}
    </div>
  );
}
