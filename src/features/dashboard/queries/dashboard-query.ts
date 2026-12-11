import { queryOptions } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { getOverdueClients } from "../api/get-overdue-clients";
import { getOverdueReceivables } from "../api/get-overdue-receivables";
import { getWeeklySummary } from "../api/get-weekly-summary";

// PRD F13: the dashboard follows a new sync without a reload.
const LIVE = {
  staleTime: 0,
  refetchInterval: 60_000,
  refetchOnWindowFocus: true,
} as const;

export function weeklySummaryQueryOptions(
  client: ApiClient,
  data: string | undefined,
) {
  return queryOptions({
    queryKey: ["dashboard", "week", data ?? "current"] as const,
    queryFn: () => getWeeklySummary(client, data),
    placeholderData: (previous) => previous,
    ...LIVE,
  });
}

export function overdueClientsQueryOptions(
  client: ApiClient,
  vendedor: string | undefined,
) {
  return queryOptions({
    queryKey: ["dashboard", "overdue", vendedor ?? ""] as const,
    queryFn: () => getOverdueClients(client, vendedor),
    ...LIVE,
  });
}

export function overdueReceivablesQueryOptions(
  client: ApiClient,
  clientId: string,
) {
  return queryOptions({
    queryKey: ["dashboard", "receivables", clientId] as const,
    queryFn: () => getOverdueReceivables(client, clientId),
  });
}
