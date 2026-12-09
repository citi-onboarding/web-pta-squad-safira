import type { ApiClient } from "@/shared/lib/api/create-client";

import { triageResultSchema } from "../types/triage";
import type { TriageResult } from "../types/triage";

export function getTriage(
  client: ApiClient,
  id: string,
  signal?: AbortSignal,
): Promise<TriageResult> {
  return client.request(`triagem/${encodeURIComponent(id)}`, {
    schema: triageResultSchema,
    signal,
  });
}
