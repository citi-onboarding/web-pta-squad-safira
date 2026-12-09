import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import { useAuthApiClient } from "@/features/auth/components/auth-api-client-context";
import { SyncRunList } from "@/features/erp-sync/components/sync-run-list";
import { syncLogAddress } from "@/features/erp-sync/lib/sync-log-address";
import { syncRunsQueryOptions } from "@/features/erp-sync/queries/sync-runs-query";
import {
  LOADING_SYNC_RUNS,
  SYNC_LOG_TEXT,
  SYNC_LOG_TITLE,
  SYNC_RUNS_LOAD_FAILED,
} from "@/features/erp-sync/types/sync-messages";
import { LoadingState } from "@/shared/components/ui/loading-state";
import { RemoteContent } from "@/shared/components/ui/remote-content";
import { parsePage } from "@/shared/lib/paginate";
import { pageToMoveTo } from "@/shared/lib/past-last-page";

// The administrator's ERP synchronization log (FRONT-11, US-002). The page
// lives in the address for reloads and return navigation.
export function SyncPage() {
  const client = useAuthApiClient();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const pagina = parsePage(searchParams.get("pagina"));
  const runs = useQuery(syncRunsQueryOptions(client, pagina));

  // A page past the last moves to the last one. A page kept on the screen
  // while the next one loads does not count.
  const moveTo = pageToMoveTo(
    runs.isPlaceholderData ? undefined : runs.data,
    pagina,
  );
  // An empty page kept on the screen while the right page loads is not an
  // empty log.
  const emptyPlaceholder =
    runs.isPlaceholderData && runs.data.itens.length === 0;
  useEffect(() => {
    if (moveTo !== null) {
      void navigate(syncLogAddress(moveTo), { replace: true });
    }
  }, [moveTo, navigate]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-title-2 font-bold">{SYNC_LOG_TITLE}</h1>
        <p className="text-body text-muted">{SYNC_LOG_TEXT}</p>
      </div>
      <RemoteContent
        data={runs.data}
        isFetching={runs.isFetching}
        isError={runs.isError}
        loadingLabel={LOADING_SYNC_RUNS}
        errorMessage={SYNC_RUNS_LOAD_FAILED}
        onRetry={() => void runs.refetch()}
      >
        {(page) =>
          moveTo !== null || emptyPlaceholder ? (
            <LoadingState label={LOADING_SYNC_RUNS} />
          ) : (
            <SyncRunList page={page} hrefForPage={syncLogAddress} />
          )
        }
      </RemoteContent>
    </div>
  );
}
