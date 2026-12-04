import type { ApiClient } from "@/shared/lib/api/create-client";

import type { CustomerOrderPage } from "../types/customer";

// GET /pedidos?clienteId=<id> (BACK-10): the first page of the client's
// orders the signed-in user can see.
export function getCustomerOrders(
  client: ApiClient,
  customerId: string,
): Promise<CustomerOrderPage> {
  void client;
  void customerId;
  return Promise.reject(new Error("Not implemented"));
}
