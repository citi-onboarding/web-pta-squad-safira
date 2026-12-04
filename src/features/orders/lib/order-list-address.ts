import { parsePage } from "@/shared/lib/paginate";

import { orderStatusSchema } from "../types/orders";
import type { OrderListFilters } from "../types/orders";

// The filters and the page of /pedidos, read from its address. Anything that
// is not a valid status reads as "every status".
export function parseOrderListAddress(
  params: URLSearchParams,
): OrderListFilters {
  const status = orderStatusSchema.safeParse(params.get("status"));

  return {
    busca: params.get("busca") ?? "",
    status: status.success ? status.data : null,
    pagina: parsePage(params.get("pagina")),
  };
}

// The address of /pedidos with these filters and page, leaving out a blank
// term, every status, and page 1.
export function orderListAddress(filters: OrderListFilters): string {
  const params = new URLSearchParams();
  if (filters.busca.trim() !== "") {
    params.set("busca", filters.busca);
  }
  if (filters.status !== null) {
    params.set("status", filters.status);
  }
  if (filters.pagina > 1) {
    params.set("pagina", String(filters.pagina));
  }

  const query = params.toString();
  return query === "" ? "/pedidos" : `/pedidos?${query}`;
}
