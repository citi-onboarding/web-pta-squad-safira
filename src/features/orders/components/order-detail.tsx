import { useQuery } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import { Link } from "react-router-dom";

import { BackLink } from "@/shared/components/ui/back-link";
import { Banner } from "@/shared/components/ui/banner";
import { ButtonLink } from "@/shared/components/ui/button";
import { EmptyState } from "@/shared/components/ui/empty-state";
import { ErrorState } from "@/shared/components/ui/error-state";
import { ExpiredContractBanner } from "@/shared/components/ui/expired-contract-banner";
import { LoadingState } from "@/shared/components/ui/loading-state";
import { PortfolioLabel } from "@/shared/components/ui/portfolio-label";
import { StatusChip } from "@/shared/components/ui/status-chip";
import type { ApiClient } from "@/shared/lib/api/create-client";
import type { ActiveSubstitution } from "@/shared/lib/portfolio-coverage";

import { POLL_INTERVAL_MS, orderQueryOptions } from "../queries/orders-query";
import {
  useOrderSubmission,
  useSendFinished,
} from "../queries/use-order-submission";
import {
  BUILT_IN_PORTAL,
  CREDIT_BARRED,
  DRAFT_SAVED,
  KEEP_BUILDING,
  LOADING_ORDER,
  LOAD_FAILED,
  ORDER_NOT_FOUND,
  ORDER_PAGE_TITLE,
  erpNumberLine,
  orderPageTitle,
} from "../types/order-messages";
import type { Order, OrderStatus } from "../types/orders";
import { contractWarningDate } from "../types/submission";
import { OrderLinesSummary } from "./order-lines-summary";
import { StatusHistory } from "./status-history";
import { SubmissionPanel } from "./submission-panel";

type OrderDetailProps = {
  client: ApiClient;
  orderId: string;
  // The notice brought from the submission, such as "Pedido enviado ao ERP: nº P-1001".
  notice?: string;
  // Pause between reads of an order in ENVIANDO.
  pollIntervalMs?: number;
  // Where "← Voltar" goes: the list the person came from, with its filters
  // and page. Without it, return to the client's profile or /clientes when
  // the order is not found.
  backTo?: string;
  readOnly?: boolean;
  // The portfolios the salesperson covers today (S3T18).
  coverages?: readonly ActiveSubstitution[];
};

// The banners by status that lead back to the editor. ERRO_DE_ENVIO and
// ENVIANDO keep FRONT-05's submission panel; RECUSADO gets its banner in
// FRONT-16.
const EDITABLE_BANNER: Partial<Record<OrderStatus, string>> = {
  RASCUNHO: DRAFT_SAVED,
  BLOQUEADO_POR_CREDITO: CREDIT_BARRED,
};

// /pedidos/:id: the number, the status, the ERP number, the client and
// salesperson line, the banner by status, the submission state of FRONT-05,
// the items, and the status history (FRONT-06).
export function OrderDetail({
  client,
  orderId,
  notice,
  pollIntervalMs = POLL_INTERVAL_MS,
  backTo,
  readOnly = false,
  coverages = [],
}: OrderDetailProps) {
  const order = useQuery(orderQueryOptions(client, orderId, pollIntervalMs));
  const [shownNotice, setShownNotice] = useState(notice);
  const showNotice = useCallback((text: string) => {
    setShownNotice(text);
  }, []);
  useSendFinished(order.data, showNotice);

  if (order.isPending) {
    return <LoadingState label={LOADING_ORDER} />;
  }

  if (order.isError) {
    return (
      <div className="flex flex-col gap-6">
        <h1 className="sr-only">{ORDER_PAGE_TITLE}</h1>
        <ErrorState
          message={LOAD_FAILED}
          onRetry={() => void order.refetch()}
        />
      </div>
    );
  }

  if (order.data === null) {
    return (
      <div className="flex flex-col gap-6">
        <h1 className="sr-only">{ORDER_PAGE_TITLE}</h1>
        <BackLink to={backTo ?? "/clientes"} />
        <EmptyState message={ORDER_NOT_FOUND} />
      </div>
    );
  }

  return (
    <OrderDetailContent
      key={order.data.id}
      client={client}
      order={order.data}
      notice={shownNotice}
      onSent={showNotice}
      pollIntervalMs={pollIntervalMs}
      backTo={backTo ?? `/clientes/${order.data.cliente.id}`}
      readOnly={readOnly}
      coverages={coverages}
    />
  );
}

type OrderDetailContentProps = {
  client: ApiClient;
  order: Order;
  notice: string | undefined;
  onSent: (notice: string) => void;
  pollIntervalMs: number;
  backTo: string;
  readOnly: boolean;
  coverages: readonly ActiveSubstitution[];
};

function OrderDetailContent({
  client,
  order,
  notice,
  onSent,
  pollIntervalMs,
  backTo,
  readOnly,
  coverages,
}: OrderDetailContentProps) {
  const submission = useOrderSubmission({ client, order, onSent });

  const banner = EDITABLE_BANNER[order.status];

  return (
    <div className="flex flex-col gap-6">
      <BackLink to={backTo} />

      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <h1 className="text-title-2 font-bold">
            {orderPageTitle(order.numero)}
          </h1>
          <span data-testid="order-status">
            <StatusChip status={order.status} />
          </span>
        </div>
        {order.numeroErp === null ? null : (
          <p className="text-body font-semibold tabular-nums">
            {erpNumberLine(order.numeroErp)}
          </p>
        )}
        <p data-testid="order-line" className="text-body text-muted">
          <Link
            to={`/clientes/${order.cliente.id}`}
            className="font-semibold text-foreground underline underline-offset-4"
          >
            {order.cliente.razaoSocial}
          </Link>
          {` · ${order.vendedor.nome ?? order.vendedor.codigoVendedor} · ${BUILT_IN_PORTAL}`}
        </p>
        <PortfolioLabel
          coverages={coverages}
          codigoVendedor={order.vendedor.codigoVendedor}
          className="self-start"
        />
      </header>

      {notice === undefined ? null : <Banner tone="info">{notice}</Banner>}

      {banner === undefined ? null : (
        <Banner tone="info">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span>{banner}</span>
            {!readOnly && (
              <ButtonLink
                variant="secondary"
                className="self-start sm:self-auto"
                to={`/pedidos/${order.id}/editar`}
              >
                {KEEP_BUILDING}
              </ButtonLink>
            )}
          </div>
        </Banner>
      )}

      <ExpiredContractBanner date={contractWarningDate(order)} />

      <SubmissionPanel
        client={client}
        order={order}
        submission={submission}
        pollIntervalMs={pollIntervalMs}
        readOnly={readOnly}
      />

      <OrderLinesSummary order={order} />

      <StatusHistory changes={order.historico} />
    </div>
  );
}
