import type { ApiClient } from "@/shared/lib/api/create-client";

import { orderSellersSchema } from "../types/orders";
import type { OrderSeller } from "../types/orders";

export function getOrderSellers(client: ApiClient): Promise<OrderSeller[]> {
  return client.request("pedidos/vendedores", { schema: orderSellersSchema });
}
