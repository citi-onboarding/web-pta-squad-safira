import type { OrderListFilters } from "../types/orders";

// The filters and the page of /pedidos, read from its address. Anything that
// is not a valid status reads as "every status".
export function parseOrderListAddress(
  params: URLSearchParams,
): OrderListFilters {
  void params;
  throw new Error("Not implemented");
}

// The address of /pedidos with these filters and page, leaving out the empty
// ones and page 1.
export function orderListAddress(filters: OrderListFilters): string {
  void filters;
  throw new Error("Not implemented");
}
