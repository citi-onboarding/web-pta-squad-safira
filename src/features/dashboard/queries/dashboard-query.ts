import { queryOptions } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { contractListQueryOptions } from "@/shared/lib/contract-list";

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

export function contractNoticesQueryOptions(
  client: ApiClient,
  enabled: boolean,
) {
  return queryOptions({
    // The contracts page's list and key (ADR-003), so saving a contract
    // also refreshes the notices.
    ...contractListQueryOptions(client),
    select: (list) =>
      list.contratos.filter(
        (contract) =>
          contract.situacao === "AVISAR" ||
          contract.situacao === "PRAZO_DE_AVISO_VENCIDO",
      ),
    enabled,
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
