import { useMutation } from "@tanstack/react-query";
import { useEffect, useRef } from "react";

import { BackLink } from "@/shared/components/ui/back-link";
import { Banner } from "@/shared/components/ui/banner";
import { EmptyState } from "@/shared/components/ui/empty-state";
import { ErrorState } from "@/shared/components/ui/error-state";
import { LoadingState } from "@/shared/components/ui/loading-state";
import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";

import { openOrderDraft } from "../api/open-order-draft";
import {
  CLIENT_BLOCKED,
  CLIENT_INACTIVE,
  CLIENT_NOT_FOUND,
  OPENING_ORDER,
  OPEN_FAILED,
} from "../types/order-messages";
import { orderProblemSchema } from "../types/orders";

type OrderDraftOpenerProps = {
  client: ApiClient;
  // The client in the address; null when the address has none.
  clienteId: string | null;
  onOpened: (orderId: string) => void;
};

type Refusal = "not-found" | "blocked" | "inactive" | "failed";

function refusalOf(error: unknown): Refusal {
  if (!(error instanceof ApiError)) {
    return "failed";
  }
  if (error.status === 404 || error.status === 400) {
    return "not-found";
  }
  const problem = orderProblemSchema.safeParse(error.body);
  if (problem.success && problem.data.codigo === "CLIENTE_BLOQUEADO") {
    return "blocked";
  }
  if (problem.success && problem.data.codigo === "CLIENTE_INATIVO") {
    return "inactive";
  }
  return "failed";
}

// The page needs a title for screen readers while the draft opens or when it
// cannot open; the order screen brings its own once the draft is open.
function PageTitle() {
  return <h1 className="sr-only">Novo pedido</h1>;
}

// Opens the user's draft for the client once, then hands its id over.
export function OrderDraftOpener({
  client,
  clienteId,
  onOpened,
}: OrderDraftOpenerProps) {
  const opening = useMutation({
    mutationFn: (id: string) => openOrderDraft(client, id),
    onSuccess: (order) => {
      onOpened(order.id);
    },
  });
  const { mutate } = opening;
  // React may mount the page twice in development; the draft opens once.
  const started = useRef(false);

  useEffect(() => {
    if (clienteId === null || started.current) {
      return;
    }
    started.current = true;
    mutate(clienteId);
  }, [clienteId, mutate]);

  if (clienteId === null) {
    return (
      <div className="flex flex-col gap-6">
        <PageTitle />
        <BackLink to="/clientes" label="Clientes" />
        <EmptyState message={CLIENT_NOT_FOUND} />
      </div>
    );
  }

  if (!opening.isError) {
    return (
      <>
        <PageTitle />
        <LoadingState label={OPENING_ORDER} />
      </>
    );
  }

  const refusal = refusalOf(opening.error);

  return (
    <div className="flex flex-col gap-6">
      <PageTitle />
      <BackLink to={`/clientes/${clienteId}`} />
      {refusal === "not-found" ? (
        <EmptyState message={CLIENT_NOT_FOUND} />
      ) : null}
      {refusal === "blocked" ? (
        <Banner tone="error">{CLIENT_BLOCKED}</Banner>
      ) : null}
      {refusal === "inactive" ? (
        <Banner tone="error">{CLIENT_INACTIVE}</Banner>
      ) : null}
      {refusal === "failed" ? (
        <ErrorState
          message={OPEN_FAILED}
          onRetry={() => {
            mutate(clienteId);
          }}
        />
      ) : null}
    </div>
  );
}
