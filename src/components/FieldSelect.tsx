import * as React from 'react';
import { cn } from 'cn';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ChevronDownIcon } from '@/components/ui/pika';

/**
 * shadcn Combobox (Popover + Command): a select you can type into to filter.
 * Composed once so Astro pages can pass options as data. The value travels in a hidden
 * input, and an empty value lets "Anywhere" leave the parameter out of the URL.
 */
export type Option = { value: string; label: string; group?: string };

type Props = {
  name: string;
  options: Option[];
  /** Label of the "no filter" choice, sent as an empty value. Omit when a choice is required (sort). */
  emptyLabel?: string;
  defaultValue?: string;
  /** Screen-reader name when there's no visible <label>. */
  ariaLabel?: string;
  id?: string;
  /** Submit the surrounding form as soon as the choice changes. */
  submitOnChange?: boolean;
  triggerClassName?: string;
  prefix?: string;
  /** Placeholder of the search box. */
  searchLabel?: string;
  /** Shown when the search finds nothing. */
  emptyText?: string;
  /** false hides the search box, for short lists. */
  searchable?: boolean;
  /** Shown before the value, e.g. an icon. */
  icon?: React.ReactNode;
};

// Roomier rows than shadcn's default; the chosen one is bold with a blue tick.
const item = 'rounded-xl py-2 pr-3 pl-3 text-[15px] data-[checked=true]:font-semibold data-[checked=true]:[&_svg]:!text-brand';

export default function FieldSelect({ name, options, emptyLabel, defaultValue = '', ariaLabel, id, submitOnChange, triggerClassName, prefix, searchLabel = 'Search…', emptyText = 'Nothing matches.', searchable = true, icon }: Props) {
  const [value, setValue] = React.useState(defaultValue || (emptyLabel ? '' : (options[0]?.value ?? '')));
  const [open, setOpen] = React.useState(false);
  const input = React.useRef<HTMLInputElement>(null);
  const changed = React.useRef(false);

  React.useEffect(() => {
    if (submitOnChange && changed.current) input.current?.form?.requestSubmit();
  }, [value, submitOnChange]);

  const pick = (v: string) => {
    changed.current = v !== value;
    setValue(v);
    setOpen(false);
  };

  const current = options.find((o) => o.value === value)?.label ?? emptyLabel ?? '';
  const groups = [...new Set(options.map((o) => o.group ?? ''))];

  return (
    <>
      <input ref={input} type="hidden" name={name} value={value} />
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          id={id}
          role="combobox"
          aria-expanded={open}
          aria-label={ariaLabel}
          className={cn(
            'flex w-fit items-center justify-between gap-1.5 rounded-lg border border-input bg-transparent text-left whitespace-nowrap outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [&_svg]:pointer-events-none [&_svg]:shrink-0',
            triggerClassName,
          )}
        >
          {icon}
          {prefix && <span className="text-muted-foreground">{prefix}</span>}
          <span className="truncate">{current}</span>
          <ChevronDownIcon className={cn('size-4 text-muted-foreground transition-transform', open && 'rotate-180')} />
        </PopoverTrigger>
        <PopoverContent
          align="start"
          sideOffset={8}
          className="w-[max(var(--radix-popover-trigger-width),15rem)] gap-0 overflow-hidden rounded-2xl border-0 p-0 shadow-[0_12px_32px_-8px_rgb(27_23_18/0.25),0_2px_6px_rgb(27_23_18/0.06)] ring-1 ring-foreground/8"
        >
          {/* Plain "contains" matching: cmdk's fuzzy default lets "ann" match Langtang. */}
          <Command filter={(v, search) => (v.toLowerCase().includes(search.trim().toLowerCase()) ? 1 : 0)}>
            {searchable && <CommandInput placeholder={searchLabel} className="h-9 text-[15px]" />}
            <CommandList className="max-h-80 p-1">
              <CommandEmpty className="py-5 text-[15px] text-muted-foreground">{emptyText}</CommandEmpty>
              {emptyLabel && (
                <CommandGroup className="p-0">
                  <CommandItem value={emptyLabel} data-checked={value === ''} onSelect={() => pick('')} className={item}>
                    {emptyLabel}
                  </CommandItem>
                </CommandGroup>
              )}
              {groups.map((g) => (
                <CommandGroup
                  key={g}
                  heading={g || undefined}
                  className="p-0 **:[[cmdk-group-heading]]:px-3 **:[[cmdk-group-heading]]:pt-2.5 **:[[cmdk-group-heading]]:pb-1 **:[[cmdk-group-heading]]:text-[12px] **:[[cmdk-group-heading]]:tracking-wide **:[[cmdk-group-heading]]:uppercase"
                >
                  {options
                    .filter((o) => (o.group ?? '') === g)
                    .map((o) => (
                      <CommandItem key={o.value} value={o.label} data-checked={o.value === value} onSelect={() => pick(o.value)} className={item}>
                        {o.label}
                      </CommandItem>
                    ))}
                </CommandGroup>
              ))}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </>
  );
}
