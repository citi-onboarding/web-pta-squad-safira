import type { ApiClient } from "@/shared/lib/api/create-client";

import type { OrderListFilters, OrderListPage } from "../types/orders";

// GET /pedidos (BACK-10): one page of the orders the signed-in user can see.
export function getOrders(
  client: ApiClient,
  filters: OrderListFilters,
): Promise<OrderListPage> {
  void client;
  void filters;
  return Promise.reject(new Error("Not implemented"));
}
