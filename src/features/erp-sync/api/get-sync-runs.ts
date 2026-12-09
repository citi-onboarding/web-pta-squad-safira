import type { ApiClient } from "@/shared/lib/api/create-client";

import { syncRunPageSchema } from "../types/sync-runs";
import type { SyncRunPage } from "../types/sync-runs";

// GET /sync/registros (BACK-04): one page of synchronization cycles, newest
// first, only for the administrator. Page 1 is sent as no parameter.
export function getSyncRuns(
  client: ApiClient,
  pagina: number,
): Promise<SyncRunPage> {
  return client.request("sync/registros", {
    schema: syncRunPageSchema,
    params: { pagina: pagina > 1 ? pagina : undefined },
  });
}
