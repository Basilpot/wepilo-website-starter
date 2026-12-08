import * as React from 'react';
import { LangProvider, useT } from '@/lib/i18n-react';
import { cn } from 'cn';
import FieldSelect from '@/components/FieldSelect';
import { optionCounts, toFields, type Facet, type FacetItem, type FacetState } from '@/lib/facets';
import { chip } from './chip';
import FilterChip from './FilterChip';
import FiltersDialog from './FiltersDialog';

/**
 * The filter row of an explore page: Filters (all of them, in a dialog), one chip per facet and a sort on the right. It is a plain GET form, so every change
 * reloads the page with the filters in the URL and the server renders the results.
 */
type Props = {
  /** Where the form submits, usually the current path. */
  action: string;
  facets: Facet[];
  /** One entry per result before filtering, for live counts. */
  items: FacetItem[];
  state: FacetState;
  q?: string;
  sort?: string;
  sorts?: { value: string; label: string }[];
  /** Singular and plural noun for "Show 5 trips". */
  noun?: [string, string];
  /** Facets to show as chips in the row; the rest are only in the dialog. Default: all. */
  chips?: string[];
  /** Page language, for the bar's own words. */
  lang?: string;
};

export default function FilterBar({ action, facets, items, state: initial, q = '', sort, sorts, noun = ['result', 'results'], chips, lang }: Props) {
  return (
    <LangProvider lang={lang}>
      <Bar action={action} facets={facets} items={items} state={initial} q={q} sort={sort} sorts={sorts} noun={noun} chips={chips} />
    </LangProvider>
  );
}

function Bar({ action, facets, items, state: initial, q = '', sort, sorts, noun = ['result', 'results'], chips }: Props) {
  const t = useT();
  const form = React.useRef<HTMLFormElement>(null);
  const [state, setState] = React.useState(initial);
  const pending = React.useRef(false);

  // Submit after React has written the new hidden inputs.
  React.useEffect(() => {
    if (!pending.current) return;
    pending.current = false;
    form.current?.requestSubmit();
  }, [state]);

  const commit = (next: FacetState) => {
    pending.current = true;
    setState(next);
  };
  const label = (n: number) => t('Show {n} {noun}', { n, noun: n === 1 ? noun[0] : noun[1] });
  const row = chips ? facets.filter((f) => chips.includes(f.key)) : facets;

  return (
    <form ref={form} method="get" action={action} role="search" aria-label={t('Filter results')} data-clean-url className="flex items-center">
      {toFields(facets, state).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      {/* The search box is in the header; a search made there is kept while filtering. */}
      {q && <input type="hidden" name="q" value={q} />}

      <div className="no-scrollbar -mx-5 flex min-w-0 flex-1 items-center gap-2 overflow-x-auto px-5 py-1 md:mx-0 md:flex-wrap md:overflow-visible md:px-0">
        <FiltersDialog facets={facets} state={state} items={items} onApply={commit} showLabel={label} />
        {row.map((f) => (
          <FilterChip
            key={f.key}
            facet={f}
            value={state[f.key] ?? []}
            counts={f.kind === 'multi' ? optionCounts(items, facets, state, f.key) : undefined}
            onApply={(v) => commit({ ...state, [f.key]: v })}
          />
        ))}
        {sorts && sorts.length > 0 && (
          <div className="shrink-0 md:ml-auto">
            <FieldSelect
              name="sort"
              ariaLabel={t('Sort by')}
              prefix={t('Sort:')}
              searchLabel={t('Search sort')}
              emptyText={t('Nothing matches.')}
              defaultValue={sort}
              options={sorts}
              submitOnChange
              triggerClassName={cn(chip, 'border-0')}
            />
          </div>
        )}
      </div>
    </form>
  );
}
