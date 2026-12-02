import type { CustomerListItem } from "../types/customer";

// Red stub (change update-navigation-and-client-search): finds nothing by
// mistake-tolerant matching yet and keeps the order it received.
export function createCustomerSearch(
  customers: readonly CustomerListItem[],
): (term: string) => CustomerListItem[] {
  return () => [...customers];
}
