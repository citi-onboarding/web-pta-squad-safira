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

// Red stub (change update-navigation-and-client-search). Green loads the
// whole portfolio once.
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- Red stub.
export function customerPortfolioQueryOptions(_client: ApiClient) {
  return queryOptions({
    queryKey: ["customers", "portfolio", "not implemented"] as const,
    queryFn: (): Promise<never> => Promise.reject(new Error("Not implemented")),
  });
}

export function customerQueryOptions(client: ApiClient, id: string) {
  return queryOptions({
    queryKey: ["customers", "detail", id] as const,
    queryFn: () => getCustomer(client, id),
  });
}
