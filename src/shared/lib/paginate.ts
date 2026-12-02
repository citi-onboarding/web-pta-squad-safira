export type Paged<Item> = {
  items: Item[];
  // The page shown, after moving an out-of-range request into range.
  page: number;
  pageCount: number;
  // Positions of the first and last items shown, counted from 1; 0 when empty.
  first: number;
  last: number;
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
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(1, Math.trunc(requestedPage)), pageCount);
  const start = (page - 1) * pageSize;
  const pageItems = items.slice(start, start + pageSize);

  return {
    items: pageItems,
    page,
    pageCount,
    first: pageItems.length === 0 ? 0 : start + 1,
    last: start + pageItems.length,
    total,
  };
}

// The page number kept in the address (`?pagina=`). Anything other than a
// plain whole number of 1 or more reads as the first page.
export function parsePage(value: string | null): number {
  if (value === null || !/^\d+$/.test(value)) {
    return 1;
  }
  return Math.max(1, Number(value));
}
