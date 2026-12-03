import { useQuery } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import { Link } from "react-router-dom";

import { BackLink } from "@/shared/components/ui/back-link";
import { Banner } from "@/shared/components/ui/banner";
import { ButtonLink } from "@/shared/components/ui/button";
import { EmptyState } from "@/shared/components/ui/empty-state";
import { ErrorState } from "@/shared/components/ui/error-state";
import { LoadingState } from "@/shared/components/ui/loading-state";
import { StatusChip } from "@/shared/components/ui/status-chip";
import type { ApiClient } from "@/shared/lib/api/create-client";

import { POLL_INTERVAL_MS, orderQueryOptions } from "../queries/orders-query";
import {
  useOrderSubmission,
  useSendFinished,
  useSendingTooLong,
} from "../queries/use-order-submission";
import { isEditable } from "../types/order-lines";
import {
  KEEP_BUILDING,
  LOADING_ORDER,
  LOAD_FAILED,
  ORDER_NOT_FOUND,
} from "../types/order-messages";
import type { Order } from "../types/orders";
import { PriceChangeModal } from "./price-change-modal";
import { SubmissionBanner } from "./submission-banner";

type OrderDetailProps = {
  client: ApiClient;
  orderId: string;
  // The notice brought from the submission, such as "Pedido enviado ao ERP: nº P-1001".
  notice?: string;
  // Pause between reads of an order in ENVIANDO.
  pollIntervalMs?: number;
};

// /pedidos/:id, the minimal order page of FRONT-05: the number, the status,
// the client, the ERP number, and the submission state. FRONT-06 completes it.
export function OrderDetail({
  client,
  orderId,
  notice,
  pollIntervalMs = POLL_INTERVAL_MS,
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
        <h1 className="sr-only">Pedido</h1>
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
        <h1 className="sr-only">Pedido</h1>
        <BackLink to="/clientes" label="Clientes" />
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
    />
  );
}

type OrderDetailContentProps = {
  client: ApiClient;
  order: Order;
  notice: string | undefined;
  onSent: (notice: string) => void;
  pollIntervalMs: number;
};

function OrderDetailContent({
  client,
  order,
  notice,
  onSent,
  pollIntervalMs,
}: OrderDetailContentProps) {
  const submission = useOrderSubmission({ client, order, onSent });
  const tooLong = useSendingTooLong(order, pollIntervalMs);

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1 className="text-title-2 font-bold">{`Pedido #${String(order.numero)}`}</h1>
        <span data-testid="order-status">
          <StatusChip status={order.status} />
        </span>
      </header>

      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-body">
        <dt className="text-muted">Cliente</dt>
        <dd>
          <Link
            to={`/clientes/${order.cliente.id}`}
            className="font-semibold underline underline-offset-4"
          >
            {order.cliente.razaoSocial}
          </Link>
        </dd>
        {order.numeroErp === null ? null : (
          <>
            <dt className="text-muted">Nº no ERP</dt>
            <dd className="font-semibold tabular-nums">{order.numeroErp}</dd>
          </>
        )}
      </dl>

      {notice === undefined ? null : <Banner tone="info">{notice}</Banner>}

      <SubmissionBanner
        order={order}
        outcome={submission.outcome}
        sending={submission.sending}
        tooLong={tooLong}
        onRetry={() => void submission.submit()}
      />

      {isEditable(order.status) ? (
        <ButtonLink
          variant="secondary"
          className="self-start"
          to={`/pedidos/${order.id}/editar`}
        >
          {KEEP_BUILDING}
        </ButtonLink>
      ) : null}

      <PriceChangeModal
        problem={
          submission.outcome?.kind === "refused" &&
          submission.outcome.problem.codigo === "PRECOS_MUDARAM"
            ? submission.outcome.problem
            : null
        }
        sending={submission.sending}
        onConfirm={(totalConfirmadoCentavos) =>
          void submission.submit({ totalConfirmadoCentavos })
        }
        onBack={submission.dismiss}
      />
    </div>
  );
}
