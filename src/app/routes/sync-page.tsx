import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import { useAuthApiClient } from "@/features/auth/components/auth-api-client-context";
import { SyncRunList } from "@/features/erp-sync/components/sync-run-list";
import { syncRunsQueryOptions } from "@/features/erp-sync/queries/sync-runs-query";
import {
  LOADING_SYNC_RUNS,
  SYNC_LOG_TEXT,
  SYNC_LOG_TITLE,
  SYNC_RUNS_LOAD_FAILED,
} from "@/features/erp-sync/types/sync-messages";
import { ErrorState } from "@/shared/components/ui/error-state";
import { LoadingState } from "@/shared/components/ui/loading-state";
import { parsePage } from "@/shared/lib/paginate";

function syncLogAddress(pagina: number): string {
  return pagina > 1 ? `/sync?pagina=${String(pagina)}` : "/sync";
}

// The administrator's ERP synchronization log (FRONT-11, US-002). The page
// lives in the address for reloads and return navigation.
export function SyncPage() {
  const client = useAuthApiClient();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const pagina = parsePage(searchParams.get("pagina"));
  const runs = useQuery(syncRunsQueryOptions(client, pagina));

  // A page after the last answers with no cycle and the real total: show the
  // last page instead. A page kept on the screen while the next one loads
  // does not count.
  const data = runs.isPlaceholderData ? undefined : runs.data;
  const lastPage =
    data === undefined
      ? 1
      : Math.max(1, Math.ceil(data.total / data.tamanhoPagina));
  const pastLastPage =
    data !== undefined && data.itens.length === 0 && pagina > lastPage;
  useEffect(() => {
    if (pastLastPage) {
      void navigate(syncLogAddress(lastPage), { replace: true });
    }
  }, [pastLastPage, lastPage, navigate]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-title-2 font-bold">{SYNC_LOG_TITLE}</h1>
        <p className="text-body text-muted">{SYNC_LOG_TEXT}</p>
      </div>
      {runs.data === undefined ? (
        runs.isFetching ? (
          <LoadingState label={LOADING_SYNC_RUNS} />
        ) : (
          <ErrorState
            message={SYNC_RUNS_LOAD_FAILED}
            onRetry={() => void runs.refetch()}
          />
        )
      ) : pastLastPage ? (
        <LoadingState label={LOADING_SYNC_RUNS} />
      ) : (
        <SyncRunList page={runs.data} hrefForPage={syncLogAddress} />
      )}
    </div>
  );
}
