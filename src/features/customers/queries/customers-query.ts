import { queryOptions } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { getCustomer } from "../api/get-customer";
import { getCustomers } from "../api/get-customers";

export function customersQueryOptions(
  client: ApiClient,
  search: { busca: string },
) {
  return queryOptions({
    queryKey: ["customers", "list", search] as const,
    // Each search shows its own loading state: the previous results are not
    // kept, so they are never read as the answer to the new term.
    queryFn: () => getCustomers(client, search),
  });
}

export function customerQueryOptions(client: ApiClient, id: string) {
  return queryOptions({
    queryKey: ["customers", "detail", id] as const,
    queryFn: () => getCustomer(client, id),
  });
}
