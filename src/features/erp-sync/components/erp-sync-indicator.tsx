import { SyncIndicator } from "@/shared/components/ui/sync-indicator";
import { parseAbsolute } from "@/shared/lib/datetime";

import type { SyncStatus } from "../types/sync-status";

type ErpSyncIndicatorProps = {
  // Undefined while loading or when the status could not be read.
  status: SyncStatus | undefined;
  className?: string;
};

// US-002: shows nothing until there is a successful synchronization to report.
export function ErpSyncIndicator({ status, className }: ErpSyncIndicatorProps) {
  if (!status?.ultimaSincronizacaoOk) {
    return null;
  }

  return (
    <SyncIndicator
      lastSyncedAt={parseAbsolute(status.ultimaSincronizacaoOk)}
      erpAvailable={status.ultimoResultado !== "FALHA"}
      className={className}
    />
  );
}
