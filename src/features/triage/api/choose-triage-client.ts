import type { ApiClient } from "@/shared/lib/api/create-client";

import { triageResultSchema } from "../types/triage";
import type { TriageResult } from "../types/triage";

export function chooseTriageClient(
  client: ApiClient,
  id: string,
  clienteId: string,
): Promise<TriageResult> {
  return client.request(`triagem/${encodeURIComponent(id)}/cliente`, {
    method: "PUT",
    body: { clienteId },
    schema: triageResultSchema,
  });
}
