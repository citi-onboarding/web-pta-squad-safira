import type { ApiClient } from "@/shared/lib/api/create-client";

import { orderSchema } from "../types/orders";
import type { Order } from "../types/orders";

// Opens the user's draft for the client: a new one (201), or the open draft
// or the order blocked by credit the user already has for the client (200).
export function openOrderDraft(
  client: ApiClient,
  clienteId: string,
): Promise<Order> {
  return client.request("pedidos", {
    method: "POST",
    body: { clienteId },
    schema: orderSchema,
  });
}
