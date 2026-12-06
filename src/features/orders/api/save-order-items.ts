import type { ApiClient } from "@/shared/lib/api/create-client";

import { orderSchema } from "../types/orders";
import type { Order, OrderItemLine } from "../types/orders";

// Replaces every item of the order. The server prices the lines, sums the
// total, checks the rules, and answers with the whole order.
export function saveOrderItems(
  client: ApiClient,
  id: string,
  itens: readonly OrderItemLine[],
): Promise<Order> {
  return client.request(`pedidos/${encodeURIComponent(id)}/itens`, {
    method: "PUT",
    body: { itens },
    schema: orderSchema,
  });
}
