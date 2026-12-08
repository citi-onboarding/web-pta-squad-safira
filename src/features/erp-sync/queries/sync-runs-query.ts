import { keepPreviousData, queryOptions } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { getSyncRuns } from "../api/get-sync-runs";

// The previous page stays on screen while the next one loads.
export function syncRunsQueryOptions(client: ApiClient, pagina: number) {
  return queryOptions({
    queryKey: ["erp-sync", "runs", pagina] as const,
    queryFn: () => getSyncRuns(client, pagina),
    placeholderData: keepPreviousData,
  });
}
