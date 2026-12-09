import { useQuery } from "@tanstack/react-query";
import { Tabs } from "radix-ui";
import { useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import { useAuthApiClient } from "@/features/auth/components/auth-api-client-context";
import { useSession } from "@/features/auth/queries/session-query";
import { CHURN_RISK_PATH } from "@/features/churn-risk/lib/churn-risk-address";
import { ContractNotices } from "@/features/dashboard/components/contract-notices";
import { OverduePanel } from "@/features/dashboard/components/overdue-panel";
import {
  WeekNavigation,
  WeekPanel,
} from "@/features/dashboard/components/week-panel";
import {
  dashboardAddress,
  parseDashboardAddress,
} from "@/features/dashboard/lib/dashboard-address";
import {
  addDays,
  isCurrentWeek,
  mondayOf,
  recifeDate,
} from "@/features/dashboard/lib/week";
import { weeklySummaryQueryOptions } from "@/features/dashboard/queries/dashboard-query";
import type {
  DashboardAddress,
  DashboardTab,
} from "@/features/dashboard/types/dashboard";
import {
  DASHBOARD_TITLE,
  LOADING_WEEK,
  NEVER_SYNCED,
  OVERDUE_TAB,
  WEEK_FAILED,
  WEEK_TAB,
  syncedAt,
} from "@/features/dashboard/types/dashboard-messages";
import { ErrorState } from "@/shared/components/ui/error-state";
import { LoadingState } from "@/shared/components/ui/loading-state";
import { apiTimestamp } from "@/shared/lib/datetime";
import { formatDateTime } from "@/shared/lib/format-date-time";

const TAB_CLASS =
  "-mb-px cursor-pointer border-b-2 border-transparent px-4 py-2 text-body font-semibold text-muted transition-colors hover:text-foreground data-[state=active]:border-primary data-[state=active]:text-foreground";

export function SalesDashboardPage() {
  const client = useAuthApiClient();
  const isManager = useSession().data?.papel === "GERENTE";
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const query = searchParams.toString();
  const address = useMemo(
    () => parseDashboardAddress(new URLSearchParams(query)),
    [query],
  );
  // A week after today has no sales yet; the current week is shown instead.
  const today = recifeDate(client.serverNow());
  const requested =
    address.data && address.data <= today ? address.data : undefined;
  const week = useQuery(weeklySummaryQueryOptions(client, requested));

  const go = (next: DashboardAddress) => {
    void navigate(dashboardAddress(next), { preventScrollReset: true });
  };
  // Without data, the requested week, or the current one after a failure, so
  // the manager can still move to another week.
  const fallbackDay = requested ?? (week.isError ? today : undefined);
  const shownWeek =
    week.data && !week.isPlaceholderData
      ? week.data.semana
      : fallbackDay
        ? {
            inicio: mondayOf(fallbackDay),
            fim: addDays(mondayOf(fallbackDay), 6),
          }
        : undefined;
  const goToWeek = (days: number) => {
    if (shownWeek) {
      go({ ...address, data: addDays(shownWeek.inicio, days) });
    }
  };
  const goToTab = (aba: DashboardTab) => {
    go({ ...address, aba });
  };

  const syncTime = week.data?.ultimaSincronizacao.titulosEm;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-title-2 font-bold">{DASHBOARD_TITLE}</h1>
        {week.data ? (
          <p className="text-body text-muted">
            {syncTime
              ? syncedAt(formatDateTime(apiTimestamp(syncTime)))
              : NEVER_SYNCED}
          </p>
        ) : null}
      </div>

      {isManager ? <ContractNotices client={client} /> : null}

      <Tabs.Root
        value={address.aba}
        onValueChange={(value) => goToTab(value as DashboardTab)}
        className="flex flex-col gap-4"
      >
        <Tabs.List className="flex border-b" aria-label={DASHBOARD_TITLE}>
          <Tabs.Trigger value="semana" className={TAB_CLASS}>
            {WEEK_TAB}
          </Tabs.Trigger>
          <Tabs.Trigger value="atraso" className={TAB_CLASS}>
            {OVERDUE_TAB}
          </Tabs.Trigger>
        </Tabs.List>

        <Tabs.Content value="semana" className="flex flex-col gap-4">
          {shownWeek ? (
            <WeekNavigation
              week={shownWeek}
              isCurrent={isCurrentWeek(shownWeek.fim, client.serverNow())}
              onPrevious={() => goToWeek(-7)}
              onNext={() => goToWeek(7)}
            />
          ) : null}
          {week.data ? (
            <WeekPanel
              summary={week.data}
              isLoading={week.isPlaceholderData}
              onOpenOverdue={() => goToTab("atraso")}
              riskListPath={CHURN_RISK_PATH}
            />
          ) : week.isError && !week.isFetching ? (
            <ErrorState
              message={WEEK_FAILED}
              onRetry={() => void week.refetch()}
            />
          ) : (
            <LoadingState label={LOADING_WEEK} />
          )}
        </Tabs.Content>

        <Tabs.Content value="atraso">
          <OverduePanel
            client={client}
            vendedor={address.vendedor}
            pagina={address.pagina}
            onSalespersonChange={(vendedor) =>
              go({ ...address, vendedor: vendedor || undefined, pagina: 1 })
            }
            hrefForPage={(pagina) => dashboardAddress({ ...address, pagina })}
          />
        </Tabs.Content>
      </Tabs.Root>
    </div>
  );
}
