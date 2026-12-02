/* eslint-disable @typescript-eslint/no-unused-vars -- Red stub: Green uses every parameter. */
// Red stub (change update-navigation-and-client-search): behaves like the
// list before pages, everything on one page. Green replaces it.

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

export function paginate<Item>(
  items: readonly Item[],
  _requestedPage: number,
  _pageSize: number,
): Paged<Item> {
  return {
    items: [...items],
    page: 1,
    pageCount: 1,
    first: items.length === 0 ? 0 : 1,
    last: items.length,
    total: items.length,
  };
}

export function parsePage(_value: string | null): number {
  return 1;
}

export function formatRange(_first: number, _last: number, _total: number) {
  return "";
}
