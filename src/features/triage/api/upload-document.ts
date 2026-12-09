import type { ApiClient } from "@/shared/lib/api/create-client";

import { triageResultSchema } from "../types/triage";
import type { TriageResult } from "../types/triage";

// The triage reads the PDF and asks the model, which may take up to 60 s.
const UPLOAD_TIMEOUT_MS = 90_000;

// Sends the PDF and, when the page has one, the client indicated at upload.
export function uploadDocument(
  client: ApiClient,
  { arquivo, clienteId }: { arquivo: File; clienteId: string | null },
): Promise<TriageResult> {
  const body = new FormData();
  body.append("arquivo", arquivo);
  if (clienteId !== null) {
    body.append("clienteId", clienteId);
  }
  return client.request("triagem", {
    method: "POST",
    body,
    schema: triageResultSchema,
    timeoutMs: UPLOAD_TIMEOUT_MS,
  });
}
