import type { ApiClient } from "@/shared/lib/api/create-client";

import { erpSalespeopleSchema } from "../types/users";
import type { ErpSalesperson } from "../types/users";

// GET /users/vendedores-erp (BACK-14): the salesperson names of the
// synchronized clients and the user holding each one.
export function listErpSalespeople(
  client: ApiClient,
): Promise<ErpSalesperson[]> {
  return client.request("users/vendedores-erp", {
    schema: erpSalespeopleSchema,
  });
}
