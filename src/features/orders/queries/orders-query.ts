import { queryOptions } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { getOrder } from "../api/get-order";
import { getOrders } from "../api/get-orders";
import { getProductCatalog } from "../api/get-product-catalog";

// Generated for the order list; FRONT-06 completes it.
export function ordersQueryOptions(client: ApiClient) {
  return queryOptions({
    queryKey: ["orders"],
    queryFn: () => getOrders(client),
  });
}

export function orderQueryOptions(client: ApiClient, id: string) {
  return queryOptions({
    queryKey: ["orders", "detail", id] as const,
    queryFn: () => getOrder(client, id),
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
