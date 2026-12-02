import type { ApiClient } from "@/shared/lib/api/create-client";

import type { CustomerListItem } from "../types/customer";
import { getCustomers } from "./get-customers";

// Red stub (change update-navigation-and-client-search): only the first page,
// as before. Green asks for every page.
export async function getCustomerPortfolio(
  client: ApiClient,
): Promise<CustomerListItem[]> {
  const page = await getCustomers(client, { busca: "" });
  return page.itens;
}
