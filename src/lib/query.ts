/** `?page=` as a positive integer, defaulting to 1. */
export const pageParam = (url: URL) => {
  const n = Number(url.searchParams.get('page'));
  return Number.isInteger(n) && n > 0 ? n : 1;
};
