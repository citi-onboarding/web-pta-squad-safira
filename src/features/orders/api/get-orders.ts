import type { ApiClient } from "@/shared/lib/api/create-client";

import { CLIENT_TERM_MAX_LENGTH, orderListPageSchema } from "../types/orders";
import type { OrderListFilters, OrderListPage } from "../types/orders";

// GET /pedidos (BACK-10): one page of the orders the signed-in user can see;
// the server decides which (RN-08) and sorts them, newest first. Only the
// filters in use are sent: the contract answers 400 to any other parameter,
// and a blank term is the same as none. The client term is `cliente` in the
// contract (PR #41, commit f3a0bcd) and `busca` in the page address. The term
// is cut to the contract's 100 characters, because it can come from the address,
// where the field's limit does not apply.
export function getOrders(
  client: ApiClient,
  filters: OrderListFilters,
): Promise<OrderListPage> {
  const busca = filters.busca.trim().slice(0, CLIENT_TERM_MAX_LENGTH);

  return client.request("pedidos", {
    schema: orderListPageSchema,
    params: {
      cliente: busca === "" ? undefined : busca,
      status: filters.status ?? undefined,
      vendedor: filters.vendedor || undefined,
      pagina: filters.pagina > 1 ? filters.pagina : undefined,
    },
  });
}
