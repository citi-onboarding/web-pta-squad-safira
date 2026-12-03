import { queryOptions } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { getCustomer } from "../api/get-customer";
import { getCustomerPortfolio } from "../api/get-customer-portfolio";

// The whole portfolio, loaded once: the term and the page are not in the key,
// so typing and paging never ask the API again (design D2).
export function customerPortfolioQueryOptions(client: ApiClient) {
  return queryOptions({
    queryKey: ["customers", "portfolio"] as const,
    queryFn: () => getCustomerPortfolio(client),
  });
}

export function customerQueryOptions(client: ApiClient, id: string) {
  return queryOptions({
    queryKey: ["customers", "detail", id] as const,
    queryFn: () => getCustomer(client, id),
  });
}
