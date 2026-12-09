// The number of the last page; an empty list still has page 1.
export function lastPage(total: number, tamanhoPagina: number): number {
  return Math.max(1, Math.ceil(total / tamanhoPagina));
}

export type Paged<Item> = {
  items: Item[];
  // The page shown, after moving an out-of-range request into range.
  page: number;
  pageCount: number;
  total: number;
};

// Splits a list into pages. A page before the first shows the first one and
// a page after the last shows the last one, so an old or edited address
// never shows an empty page while there are items.
export function paginate<Item>(
  items: readonly Item[],
  requestedPage: number,
  pageSize: number,
): Paged<Item> {
  const total = items.length;
  const pageCount = lastPage(total, pageSize);
  const page = Math.min(Math.max(1, Math.trunc(requestedPage)), pageCount);
  const start = (page - 1) * pageSize;
  const pageItems = items.slice(start, start + pageSize);

  return { items: pageItems, page, pageCount, total };
}

// The largest page the backend accepts on its lists; a larger number is
// refused with 400, which no retry can fix.
export const MAX_PAGE = 10000;

// The page number kept in the address (`?pagina=`). Anything other than a
// plain whole number of 1 or more reads as the first page, and a number above
// MAX_PAGE reads as MAX_PAGE.
export function parsePage(value: string | null): number {
  if (value === null || !/^\d+$/.test(value)) {
    return 1;
  }
  return Math.min(MAX_PAGE, Math.max(1, Number(value)));
}
