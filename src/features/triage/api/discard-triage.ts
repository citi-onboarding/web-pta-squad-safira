import type { ApiClient } from "@/shared/lib/api/create-client";

import { triageResultSchema } from "../types/triage";
import type { TriageResult } from "../types/triage";

export function discardTriage(
  client: ApiClient,
  id: string,
): Promise<TriageResult> {
  return client.request(`triagem/${encodeURIComponent(id)}/descartar`, {
    method: "POST",
    schema: triageResultSchema,
  });
}
