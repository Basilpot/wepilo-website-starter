import * as React from 'react';

/**
 * Add-ons a visitor has picked on this page, waiting for their enquiry. "Add to my enquiry"
 * puts one here quietly (with a small animation) instead of opening the form; the enquiry
 * form then lists them and sends them with the message. Kept per page for the browser tab
 * (sessionStorage), so a reload keeps the picks.
 */
const key = () => `enquiry-addons:${location.pathname}`;
const listeners = new Set<() => void>();
let cache: string[] | null = null;

function read(): string[] {
  if (cache) return cache;
  try {
    cache = JSON.parse(sessionStorage.getItem(key()) ?? '[]');
  } catch {
    cache = [];
  }
  return (cache = Array.isArray(cache) ? cache : []);
}

function write(list: string[]) {
  cache = list;
  try {
    sessionStorage.setItem(key(), JSON.stringify(list));
  } catch {
    /* private mode: keep it in memory only */
  }
  listeners.forEach((l) => l());
}

export const addons = {
  list: read,
  has: (name: string) => read().includes(name),
  add: (name: string) => !read().includes(name) && write([...read(), name]),
  remove: (name: string) => write(read().filter((n) => n !== name)),
  clear: () => write([]),
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
};

const empty: string[] = [];

/** The picked add-ons, kept in step across every island on the page. */
export function usePickedAddons() {
  return React.useSyncExternalStore(addons.subscribe, addons.list, () => empty);
}

/** The line the enquiry email starts with, e.g. "Add-ons I'd like: Porter, Extra night." */
export const addonsLine = (list: string[]) => (list.length ? `Add-ons I'd like: ${list.join(', ')}.` : '');
