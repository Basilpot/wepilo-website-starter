/** Shared look of the pill buttons in the filter bar (filter chips, Filters, Sort, search). */
export const chip =
  'inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-muted px-4 text-[15px] font-medium whitespace-nowrap text-foreground outline-none transition-[background-color,box-shadow] hover:bg-[color-mix(in_oklch,var(--muted),var(--foreground)_7%)] focus-visible:ring-3 focus-visible:ring-ring/30 [&_svg]:shrink-0';

/** A chip whose filter is set. */
export const chipOn = 'bg-brand/10 text-brand shadow-[inset_0_0_0_1.5px_var(--color-brand)] hover:bg-brand/15';

/** A chip whose popover is open. */
export const chipOpen = 'shadow-[inset_0_0_0_2px_var(--color-brand)]';
