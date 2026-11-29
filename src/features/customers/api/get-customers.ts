import type { ApiClient } from "@/shared/lib/api/create-client";

import { customerPageSchema } from "../types/customer";
import type { CustomerPage } from "../types/customer";

type CustomerSearch = {
  // As typed; the API trims it and decides how it matches (BACK-05).
  busca: string;
};

// Only the first page: past 60 matches the screen asks to refine the search.
export function getCustomers(
  client: ApiClient,
  { busca }: CustomerSearch,
): Promise<CustomerPage> {
  return client.request("clientes", {
    schema: customerPageSchema,
    params: { busca: busca === "" ? undefined : busca, pagina: 1 },
  });
}
