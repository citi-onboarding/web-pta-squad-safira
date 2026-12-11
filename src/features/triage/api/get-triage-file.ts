import type { ApiClient } from "@/shared/lib/api/create-client";

// The PDF of the triage, read with the session: the API does not let another
// origin frame it, so the page shows a local copy.
export function getTriageFile(
  client: ApiClient,
  id: string,
  signal?: AbortSignal,
): Promise<Blob> {
  return client.download(`triagem/${encodeURIComponent(id)}/arquivo`, {
    signal,
  });
}
