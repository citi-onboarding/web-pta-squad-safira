import type { ApiClient } from "@/shared/lib/api/create-client";

import { orderListPageSchema } from "../types/orders";
import type { OrderListFilters, OrderListPage } from "../types/orders";

// GET /pedidos (BACK-10): one page of the orders the signed-in user can see;
// the server decides which (RN-08) and sorts them, newest first. Only the
// filters in use are sent: the contract answers 400 to any other parameter,
// and a blank term is the same as none.
export function getOrders(
  client: ApiClient,
  filters: OrderListFilters,
): Promise<OrderListPage> {
  const busca = filters.busca.trim();

  return client.request("pedidos", {
    schema: orderListPageSchema,
    params: {
      busca: busca === "" ? undefined : busca,
      status: filters.status ?? undefined,
      pagina: filters.pagina > 1 ? filters.pagina : undefined,
    },
  });
}
