import type { APIRoute } from 'astro';

/** No-JS fallback for the language switcher: redirects to a same-site path. */
export const GET: APIRoute = ({ url, redirect }) => {
  const to = url.searchParams.get('to') ?? '/';
  return redirect(to.startsWith('/') && !to.startsWith('//') ? to : '/', 303);
};
