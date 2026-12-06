import { queryOptions } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { getSyncStatus } from "../api/get-sync-status";

export function syncStatusQueryOptions(client: ApiClient) {
  return queryOptions({
    queryKey: ["erp-sync", "status"] as const,
    queryFn: () => getSyncStatus(client),
    // The indicator is optional: a failure hides it instead of insisting.
    retry: false,
  });
}
