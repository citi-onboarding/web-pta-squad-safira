import { parsePage } from "@/shared/lib/paginate";

import { SELLER_CODE_MAX_LENGTH, orderStatusSchema } from "../types/orders";
import type { OrderListFilters } from "../types/orders";

// The highest page GET /pedidos accepts (BACK-10).
export const MAX_ORDER_PAGE = 10_000;

// The filters and the page of /pedidos, read from its address. Anything that
// is not a valid status reads as "every status", and a page above the
// contract's limit reads as the limit.
export function parseOrderListAddress(
  params: URLSearchParams,
  showSeller = false,
): OrderListFilters {
  const status = orderStatusSchema.safeParse(params.get("status"));
  const vendedor = showSeller ? params.get("vendedor")?.trim() : undefined;

  return {
    busca: params.get("busca") ?? "",
    status: status.success ? status.data : null,
    ...(vendedor && vendedor.length <= SELLER_CODE_MAX_LENGTH
      ? { vendedor }
      : {}),
    pagina: Math.min(parsePage(params.get("pagina")), MAX_ORDER_PAGE),
  };
}

// The address of /pedidos with these filters and page: the term without
// spaces at the ends, leaving out a blank term, every status, and page 1.
export function orderListAddress(filters: OrderListFilters): string {
  const params = new URLSearchParams();
  const busca = filters.busca.trim();
  if (busca !== "") {
    params.set("busca", busca);
  }
  if (filters.status !== null) {
    params.set("status", filters.status);
  }
  if (filters.vendedor) {
    params.set("vendedor", filters.vendedor);
  }
  if (filters.pagina > 1) {
    params.set("pagina", String(filters.pagina));
  }

  const query = params.toString();
  return query === "" ? "/pedidos" : `/pedidos?${query}`;
}
