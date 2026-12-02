import type { ApiClient } from "@/shared/lib/api/create-client";

import { ordersSchema } from "../types/orders";

export function getOrders(client: ApiClient) {
  return client.request("orders", { schema: ordersSchema });
}
