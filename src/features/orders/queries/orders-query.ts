import { queryOptions } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { getOrder } from "../api/get-order";
import { getOrderSellers } from "../api/get-order-sellers";
import { getOrders } from "../api/get-orders";
import { getProductCatalog } from "../api/get-product-catalog";
import type { OrderListFilters } from "../types/orders";

// One page of the order list. Scope, filters and page identify the query. The
// list is read again every time it is shown (`staleTime: 0`), because a send
// or a save only updates the open order. While another page of the same
// filters loads, the previous page stays, so the list does not leave the
// screen; a new filter starts from the loading state.
export function ordersQueryOptions(
  client: ApiClient,
  filters: OrderListFilters,
  scope: "assigned" | "all",
) {
  return queryOptions({
    queryKey: ["orders", "list", scope, filters] as const,
    queryFn: () => getOrders(client, filters),
    staleTime: 0,
    placeholderData: (previous, previousQuery) => {
      if (previousQuery?.queryKey[2] !== scope) {
        return undefined;
      }
      const shown = previousQuery.queryKey[3];
      return shown.busca === filters.busca &&
        shown.status === filters.status &&
        shown.vendedor === filters.vendedor
        ? previous
        : undefined;
    },
  });
}

export function orderSellersQueryOptions(client: ApiClient, enabled: boolean) {
  return queryOptions({
    queryKey: ["orders", "sellers"] as const,
    queryFn: () => getOrderSellers(client),
    enabled,
  });
}

// An order in ENVIANDO is read again at this pace until it leaves it.
export const POLL_INTERVAL_MS = 3_000;

export function orderQueryOptions(
  client: ApiClient,
  id: string,
  pollIntervalMs = POLL_INTERVAL_MS,
) {
  return queryOptions({
    queryKey: ["orders", "detail", id] as const,
    queryFn: () => getOrder(client, id),
    refetchInterval: (query) =>
      query.state.data?.status === "ENVIANDO" ? pollIntervalMs : false,
  });
}

export function productCatalogQueryOptions(client: ApiClient) {
  return queryOptions({
    queryKey: ["orders", "products"] as const,
    queryFn: () => getProductCatalog(client),
    staleTime: 60_000,
    // The loader retries an inconsistent snapshot. Oversized catalogs require
    // a change on the server, so repeating their first page doesn't help.
    retry: false,
  });
}
