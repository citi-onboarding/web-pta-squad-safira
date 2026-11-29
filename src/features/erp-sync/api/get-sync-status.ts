import type { ApiClient } from "@/shared/lib/api/create-client";

import { syncStatusSchema } from "../types/sync-status";
import type { SyncStatus } from "../types/sync-status";

export function getSyncStatus(client: ApiClient): Promise<SyncStatus> {
  return client.request("sync/status", { schema: syncStatusSchema });
}
