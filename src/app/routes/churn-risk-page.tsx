import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useEffect, useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import { useAuthApiClient } from "@/features/auth/components/auth-api-client-context";
import { useSession } from "@/features/auth/queries/session-query";
import { ChurnRiskFilters } from "@/features/churn-risk/components/churn-risk-filters";
import { ChurnRiskList } from "@/features/churn-risk/components/churn-risk-list";
import { ContactRecording } from "@/features/churn-risk/components/contact-recording";
import {
  churnRiskAddress,
  parseChurnRiskAddress,
} from "@/features/churn-risk/lib/churn-risk-address";
import { isStaleCalculation } from "@/features/churn-risk/lib/stale-calculation";
import { useContactRecording } from "@/features/churn-risk/lib/use-contact-recording";
import { churnRiskListQueryOptions } from "@/features/churn-risk/queries/churn-risk-query";
import type { ChurnRiskListFilters } from "@/features/churn-risk/types/churn-risk";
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
  staleCalculation,
} from "@/features/churn-risk/types/churn-risk-messages";
import { Banner } from "@/shared/components/ui/banner";
import { EmptyState } from "@/shared/components/ui/empty-state";
import { ErrorState } from "@/shared/components/ui/error-state";
import { LoadingState } from "@/shared/components/ui/loading-state";
import { Pagination } from "@/shared/components/ui/pagination";
import { apiTimestamp } from "@/shared/lib/datetime";
import { formatDateTime, formatDay } from "@/shared/lib/format-date-time";
import { paginate } from "@/shared/lib/paginate";

// Pages of 25, like the other lists; the API sends the whole list.
const CLIENTS_PER_PAGE = 25;

// FRONT-10 (S3T05): the clients at high and medium churn risk. The filters
// and the page live in the address, so reload, sharing and the back button
// keep them; the server applies the portfolio of the role (RN-08), the
// salesperson and segment filters and the order. "Só com contato atrasado"
// and the pages are applied here: the contract accepts no other parameter.
export function ChurnRiskPage() {
  const client = useAuthApiClient();
  const role = useSession().data?.papel;
  const allPortfolios = role === "GERENTE" || role === "FINANCEIRO";
  // Question 20: the salesperson records the contacts of their portfolio,
  // the manager those of any client; finance only reads.
  const canRecord = role === "GERENTE" || role === "VENDEDOR";
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const query = searchParams.toString();
  const address = useMemo(
    () => parseChurnRiskAddress(new URLSearchParams(query), allPortfolios),
    [query, allPortfolios],
  );
  const { filters, lateOnly } = address;
  // While the list of a new filter loads, the previous answer keeps the
  // filter options, so the filters never leave the page (nor the focus).
  const list = useQuery({
    ...churnRiskListQueryOptions(
      client,
      filters,
      allPortfolios ? "all" : "assigned",
    ),
    placeholderData: keepPreviousData,
  });
  const contact = useContactRecording(client);

  // Any filter change goes back to page 1.
  function handleFilters(next: ChurnRiskListFilters, nextLateOnly: boolean) {
    contact.clearNotice();
    void navigate(
      churnRiskAddress({ filters: next, lateOnly: nextLateOnly, page: 1 }),
      { preventScrollReset: true },
    );
  }

  const filtered =
    filters.vendedor !== undefined ||
    filters.segmento !== undefined ||
    lateOnly;
  // The answer of the current filters; the previous one only feeds the
  // filter options while the new one loads.
  const data = list.isPlaceholderData ? undefined : list.data;
  const options = list.data;
  const paged =
    data === undefined
      ? undefined
      : paginate(
          lateOnly
            ? data.itens.filter((item) => item.contatoAtrasado)
            : data.itens,
          address.page,
          CLIENTS_PER_PAGE,
        );

  // A page out of range shows the nearest one and moves the address there.
  const moveTo =
    paged !== undefined && paged.page !== address.page ? paged.page : null;
  useEffect(() => {
    if (moveTo !== null) {
      void navigate(churnRiskAddress({ ...address, page: moveTo }), {
        replace: true,
        preventScrollReset: true,
      });
    }
  }, [moveTo, address, navigate]);

  let content;
  if (paged) {
    content =
      paged.total === 0 ? (
        <EmptyState message={filtered ? NOBODY_WITH_FILTERS : NOBODY_AT_RISK} />
      ) : (
        <div className="flex flex-col gap-3">
          <p className="text-caption font-semibold text-muted">
            {clientCount(paged.total)}
          </p>
          <ChurnRiskList
            items={paged.items}
            showSeller={allPortfolios}
            onRecordContact={canRecord ? contact.start : undefined}
          />
          <Pagination
            page={paged.page}
            pageCount={paged.pageCount}
            hrefFor={(page) => churnRiskAddress({ ...address, page })}
          />
        </div>
      );
  } else if (list.isError) {
    content = (
      <ErrorState
        message={RISKS_LOAD_FAILED}
        onRetry={() => void list.refetch()}
      />
    );
  } else {
    // Also while the browser is offline and the request waits.
    content = <LoadingState label={LOADING_RISKS} />;
  }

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
              {calculatedAt(formatDateTime(apiTimestamp(data.calculadoEm)))}
            </span>{" "}
            {RECALCULATED_WEEKLY}
          </p>
        ) : null}
      </div>

      {data?.calculadoEm &&
      isStaleCalculation(data.calculadoEm, client.serverNow()) ? (
        <Banner tone="info">
          {staleCalculation(formatDay(apiTimestamp(data.calculadoEm)))}
        </Banner>
      ) : null}

      <ContactRecording recording={contact} />

      {data?.calculadoEm === null ? (
        <EmptyState
          message={NOT_CALCULATED}
          description={NOT_CALCULATED_TEXT}
        />
      ) : (
        <>
          {/* Outside the part that depends on the answer: a filter can be
              changed or cleared while a list loads or after it fails. */}
          <ChurnRiskFilters
            filters={filters}
            lateOnly={lateOnly}
            sellers={options?.vendedores ?? []}
            segments={options?.segmentos ?? []}
            showSeller={allPortfolios}
            onChange={handleFilters}
          />
          {content}
        </>
      )}
    </div>
  );
}
