import { queryOptions, useQuery } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { listErpSalespeople } from "../api/list-erp-salespeople";
import { listUsers } from "../api/list-users";

// Every users query starts with this key, so one invalidation reads the list
// and the ERP salespeople again.
export const USERS_KEY = ["users"] as const;

export function usersQueryOptions(client: ApiClient) {
  return queryOptions({
    queryKey: [...USERS_KEY, "list"] as const,
    queryFn: () => listUsers(client),
  });
}

export function erpSalespeopleQueryOptions(client: ApiClient) {
  return queryOptions({
    queryKey: [...USERS_KEY, "erp-salespeople"] as const,
    queryFn: () => listErpSalespeople(client),
  });
}

// Whether the form may send: while a form shows "Vendedor no ERP", only after
// the names loaded, because a failed or pending load hides the chosen name.
export function useErpSalespeopleReady(
  client: ApiClient,
  needed: boolean,
): boolean {
  const salespeople = useQuery({
    ...erpSalespeopleQueryOptions(client),
    enabled: needed,
  });
  return !needed || salespeople.data !== undefined;
}
