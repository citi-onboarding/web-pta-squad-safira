import { queryOptions } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { getTriage } from "../api/get-triage";
import { getTriageFile } from "../api/get-triage-file";

export function triageQueryOptions(client: ApiClient, id: string) {
  return queryOptions({
    queryKey: ["triage", id] as const,
    queryFn: ({ signal }) => getTriage(client, id, signal),
  });
}

// The PDF is kept only while the page shows it (design, "The document beside
// the result").
export function triageFileQueryOptions(client: ApiClient, id: string) {
  return queryOptions({
    // Not under ["triage", id]: reading the result again keeps the PDF.
    queryKey: ["triage-file", id] as const,
    queryFn: ({ signal }) => getTriageFile(client, id, signal),
    gcTime: 0,
    staleTime: Infinity,
    retry: false,
  });
}
