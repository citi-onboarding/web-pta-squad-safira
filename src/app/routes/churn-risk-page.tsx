import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import { useAuthApiClient } from "@/features/auth/components/auth-api-client-context";
import { useSession } from "@/features/auth/queries/session-query";
import { ChurnRiskFilters } from "@/features/churn-risk/components/churn-risk-filters";
import { ChurnRiskList } from "@/features/churn-risk/components/churn-risk-list";
import { ContactDialog } from "@/features/churn-risk/components/contact-dialog";
import {
  churnRiskAddress,
  parseChurnRiskAddress,
} from "@/features/churn-risk/lib/churn-risk-address";
import {
  churnRiskListQueryOptions,
  useRecordChurnRiskContact,
} from "@/features/churn-risk/queries/churn-risk-query";
import type {
  ChurnRiskFilters as Filters,
  ChurnRiskListItem,
} from "@/features/churn-risk/types/churn-risk";
import {
  ALL_PORTFOLIOS_TEXT,
  CHURN_RISK_TITLE,
  LOADING_RISKS,
  NOBODY_AT_RISK,
  NOBODY_WITH_FILTERS,
  NOT_CALCULATED,
  NOT_CALCULATED_TEXT,
  OWN_PORTFOLIO_TEXT,
  RECALCULATED_WEEKLY,
  RISKS_LOAD_FAILED,
  calculatedAt,
  clientCount,
  contactAlreadyRecorded,
  contactRecorded,
  riskOutdated,
} from "@/features/churn-risk/types/churn-risk-messages";
import { Banner } from "@/shared/components/ui/banner";
import { EmptyState } from "@/shared/components/ui/empty-state";
import { ErrorState } from "@/shared/components/ui/error-state";
import { LoadingState } from "@/shared/components/ui/loading-state";
import { parseAbsolute } from "@/shared/lib/datetime";
import { formatDateTime } from "@/shared/lib/format-date-time";

// FRONT-10 (S3T05): the clients at high and medium churn risk. The filters
// live in the address, so reload, sharing and the back button keep them; the
// server applies the portfolio of the role (RN-08), the filters and the order.
export function ChurnRiskPage() {
  const client = useAuthApiClient();
  const role = useSession().data?.papel;
  const allPortfolios = role === "GERENTE" || role === "FINANCEIRO";
  const canRecord = role === "GERENTE";
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const query = searchParams.toString();
  const filters = useMemo(
    () => parseChurnRiskAddress(new URLSearchParams(query), allPortfolios),
    [query, allPortfolios],
  );
  const list = useQuery(
    churnRiskListQueryOptions(
      client,
      filters,
      allPortfolios ? "all" : "assigned",
    ),
  );
  const recordContact = useRecordChurnRiskContact(client);
  const [confirming, setConfirming] = useState<ChurnRiskListItem | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  function handleFilters(next: Filters) {
    setNotice(null);
    void navigate(churnRiskAddress(next), { preventScrollReset: true });
  }

  function handleConfirm(item: ChurnRiskListItem) {
    const company = item.cliente.razaoSocial;
    recordContact.mutate(item.riscoId, {
      onSuccess: (result) => {
        setConfirming(null);
        setNotice(
          result.kind === "recorded"
            ? contactRecorded(company)
            : result.kind === "already-recorded"
              ? contactAlreadyRecorded(company)
              : riskOutdated(company),
        );
      },
    });
  }

  const filtered =
    filters.vendedor !== undefined || filters.segmento !== undefined;
  const data = list.data;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-title-2 font-bold">{CHURN_RISK_TITLE}</h1>
        <p className="text-body text-muted">
          {allPortfolios ? ALL_PORTFOLIOS_TEXT : OWN_PORTFOLIO_TEXT}
        </p>
        {data?.calculadoEm ? (
          <p className="text-body text-muted">
            <span className="font-semibold text-foreground tabular-nums">
              {calculatedAt(formatDateTime(parseAbsolute(data.calculadoEm)))}
            </span>{" "}
            {RECALCULATED_WEEKLY}
          </p>
        ) : null}
      </div>

      {notice ? <Banner tone="info">{notice}</Banner> : null}

      {data === undefined ? (
        list.isFetching ? (
          <LoadingState label={LOADING_RISKS} />
        ) : (
          <ErrorState
            message={RISKS_LOAD_FAILED}
            onRetry={() => void list.refetch()}
          />
        )
      ) : data.calculadoEm === null ? (
        <EmptyState
          message={NOT_CALCULATED}
          description={NOT_CALCULATED_TEXT}
        />
      ) : (
        <>
          <ChurnRiskFilters
            filters={filters}
            sellers={data.vendedores}
            segments={data.segmentos}
            showSeller={allPortfolios}
            onChange={handleFilters}
          />
          {data.itens.length === 0 ? (
            <EmptyState
              message={filtered ? NOBODY_WITH_FILTERS : NOBODY_AT_RISK}
            />
          ) : (
            <div className="flex flex-col gap-3">
              <p className="text-caption font-semibold text-muted">
                {clientCount(data.itens.length)}
              </p>
              <ChurnRiskList
                items={data.itens}
                showSeller={allPortfolios}
                onRecordContact={
                  canRecord
                    ? (item) => {
                        recordContact.reset();
                        setConfirming(item);
                      }
                    : undefined
                }
              />
            </div>
          )}
        </>
      )}

      {canRecord ? (
        <ContactDialog
          item={confirming}
          recording={recordContact.isPending}
          failed={recordContact.isError}
          onCancel={() => {
            setConfirming(null);
          }}
          onConfirm={handleConfirm}
        />
      ) : null}
    </div>
  );
}
