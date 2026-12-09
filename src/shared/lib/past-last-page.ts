// What a server-paged list needs to know about its page.
export type ServerPage = {
  itens: readonly unknown[];
  total: number;
  tamanhoPagina: number;
};

// The number of the last page; an empty list still has page 1.
export function lastPage(total: number, tamanhoPagina: number): number {
  return Math.max(1, Math.ceil(total / tamanhoPagina));
}

// A page after the last answers with no item and the real total. Returns the
// last page to show instead (1 when the list is empty), or null when the
// requested page is fine or not known yet.
export function pageToMoveTo(
  page: ServerPage | undefined,
  requested: number,
): number | null {
  if (page === undefined || page.itens.length > 0) {
    return null;
  }
  const last = lastPage(page.total, page.tamanhoPagina);
  return requested > last ? last : null;
}
