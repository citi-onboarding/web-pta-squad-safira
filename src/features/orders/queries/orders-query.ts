import { queryOptions } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { getOrder } from "../api/get-order";
import { getOrders } from "../api/get-orders";
import { searchProducts } from "../api/search-products";

// Generated for the order list; FRONT-06 completes it.
export function ordersQueryOptions(client: ApiClient) {
  return queryOptions({
    queryKey: ["orders"],
    queryFn: () => getOrders(client),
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

export function productSearchQueryOptions(client: ApiClient, busca: string) {
  return queryOptions({
    queryKey: ["orders", "products", busca] as const,
    queryFn: () => searchProducts(client, busca),
    // An empty field shows no results and asks nothing.
    enabled: busca.trim() !== "",
  });
}
