import { Banner } from "@/shared/components/ui/banner";
import { parseAbsolute } from "@/shared/lib/datetime";
import { formatDateTime } from "@/shared/lib/format-date-time";

import type { SyncStatus } from "../types/sync-status";

type ErpDownBannerProps = {
  status: SyncStatus | undefined;
  className?: string;
};

// US-002: when the latest run failed, the data on screen is from the last
// successful synchronization. The API does not say when it tries again.
export function ErpDownBanner({ status, className }: ErpDownBannerProps) {
  if (status?.ultimoResultado !== "FALHA" || !status.ultimaSincronizacaoOk) {
    return null;
  }

  const when = formatDateTime(parseAbsolute(status.ultimaSincronizacaoOk));

  return (
    <Banner tone="error" className={className}>
      {`O ERP está fora do ar. Você está vendo os dados sincronizados em ${when}.`}
    </Banner>
  );
}
