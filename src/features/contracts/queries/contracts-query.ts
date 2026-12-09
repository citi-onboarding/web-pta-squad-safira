import { queryOptions } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { listContracts } from "../api/list-contracts";

// Every contract under one key: the status filter and the page are not in
// it, so choosing them never asks the server again (design D2).
export const CONTRACTS_KEY = ["contracts"] as const;

export function contractsQueryOptions(client: ApiClient) {
  return queryOptions({
    queryKey: [...CONTRACTS_KEY, "list"] as const,
    queryFn: () => listContracts(client),
  });
}
