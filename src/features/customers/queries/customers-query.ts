import { keepPreviousData, queryOptions } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { getCustomer } from "../api/get-customer";
import { getCustomers } from "../api/get-customers";

export function customersQueryOptions(
  client: ApiClient,
  search: { busca: string },
) {
  return queryOptions({
    queryKey: ["customers", "list", search] as const,
    queryFn: () => getCustomers(client, search),
    // Keep the previous results on screen while the next search loads.
    placeholderData: keepPreviousData,
  });
}

export function customerQueryOptions(client: ApiClient, id: string) {
  return queryOptions({
    queryKey: ["customers", "detail", id] as const,
    queryFn: () => getCustomer(client, id),
  });
}
