import type { ApiClient } from "@/shared/lib/api/create-client";

import { customerOrderPageSchema } from "../types/customer";
import type { CustomerOrderPage } from "../types/customer";

// GET /pedidos?clienteId=<id> (BACK-10): the first page of the client's
// orders the signed-in user can see, newest first. The server decides which
// (RN-08): for a client outside the portfolio it answers an empty page, not
// 404, the same as a client without orders.
export function getCustomerOrders(
  client: ApiClient,
  customerId: string,
): Promise<CustomerOrderPage> {
  return client.request("pedidos", {
    schema: customerOrderPageSchema,
    params: { clienteId: customerId },
  });
}
