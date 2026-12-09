import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router-dom";

import { Banner } from "@/shared/components/ui/banner";
import { ButtonLink } from "@/shared/components/ui/button";
import { EmptyState } from "@/shared/components/ui/empty-state";
import { ErrorState } from "@/shared/components/ui/error-state";
import { LoadingState } from "@/shared/components/ui/loading-state";
import type { ApiClient } from "@/shared/lib/api/create-client";

import type { ItemReview, ItemReviews } from "../lib/order-review";
import { isNotFound } from "../lib/triage-problems";
import { triageQueryOptions } from "../queries/triage-query";
import {
  ALREADY_ORDER,
  CONTRACT_BY_MANAGER,
  CONTRACT_PROPOSAL,
  DISCARDED,
  OTHER_DOCUMENT,
  RESULT_FAILED,
  RESULT_LOADING,
  RESULT_NOT_FOUND,
  TYPE_NAMES,
  UNREAD_TEXT,
  UNREAD_TITLE,
} from "../types/triage-messages";
import type { TriageResult as TriageResultData } from "../types/triage";
import { AgentSteps } from "./agent-steps";
import { ClientSection } from "./client-picker";
import { ConfirmOrder } from "./confirm-order";
import { DiscardTriageAction } from "./discard-triage-action";
import { DocumentPreview } from "./document-preview";
import { Notes } from "./notes";
import { OrderDraftItems } from "./order-draft-items";

type TriageResultProps = {
  client: ApiClient;
  triageId: string;
  // The signed-in role; it only decides the contract texts.
  role: "VENDEDOR" | "GERENTE";
  onOrderOpened: (orderId: string, notice: string) => void;
};

// Where to build the order by hand: the client's new order, or the client
// list when the document has no client.
function manualOrderHref(result: TriageResultData) {
  return result.cliente
    ? `/pedidos/novo?cliente=${result.cliente.id}`
    : "/clientes";
}

export function TriageResult({
  client,
  triageId,
  role,
  onOrderOpened,
}: TriageResultProps) {
  const triage = useQuery(triageQueryOptions(client, triageId));

  if (triage.isPending) {
    return <LoadingState label={RESULT_LOADING} />;
  }
  if (triage.data === undefined) {
    return isNotFound(triage.error) ? (
      <EmptyState message={RESULT_NOT_FOUND} />
    ) : (
      <ErrorState
        message={RESULT_FAILED}
        onRetry={() => void triage.refetch()}
      />
    );
  }
  return (
    <ResultView
      client={client}
      result={triage.data}
      role={role}
      onOrderOpened={onOrderOpened}
    />
  );
}

type ResultViewProps = {
  client: ApiClient;
  result: TriageResultData;
  role: "VENDEDOR" | "GERENTE";
  onOrderOpened: (orderId: string, notice: string) => void;
};

function ResultView({ client, result, role, onOrderOpened }: ResultViewProps) {
  const [reviews, setReviews] = useState<ItemReviews>({});
  const pending = result.situacao === "AGUARDANDO_CONFIRMACAO";
  const unread = result.situacao === "ERRO";
  const discardable = pending || unread;

  function review(posicao: number, next: ItemReview | undefined) {
    setReviews((current) => ({ ...current, [posicao]: next }));
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <DocumentPreview
        client={client}
        triageId={result.id}
        fileName={result.arquivo}
      />

      <div className="flex min-w-0 flex-col gap-6">
        <div className="flex flex-col gap-1">
          <p className="text-caption break-words text-muted">
            {result.arquivo}
          </p>
          {result.tipo === null ? null : (
            <>
              <p className="text-title-3 font-semibold">
                {`O agente classificou como ${TYPE_NAMES[result.tipo]}`}
              </p>
              <p className="text-body">{result.motivo}</p>
            </>
          )}
        </div>

        {result.situacao === "DESCARTADO" ? (
          <Banner tone="info">{DISCARDED}</Banner>
        ) : null}
        {result.situacao === "CONFIRMADO" ? (
          <Banner tone="info">
            <span className="flex flex-col gap-1">
              <span>{ALREADY_ORDER}</span>
              <Link
                to="/pedidos"
                className="font-semibold underline underline-offset-4"
              >
                Ver pedidos
              </Link>
            </span>
          </Banner>
        ) : null}

        {unread ? (
          <div className="flex flex-col gap-3">
            <p className="text-title-3 font-semibold">{UNREAD_TITLE}</p>
            <p className="text-body">{UNREAD_TEXT}</p>
            <div className="flex flex-wrap gap-3">
              <ButtonLink
                to={
                  result.cliente
                    ? `/triagem?cliente=${result.cliente.id}`
                    : "/triagem"
                }
              >
                Enviar outro documento
              </ButtonLink>
              <ButtonLink to={manualOrderHref(result)} variant="secondary">
                Montar pedido manualmente
              </ButtonLink>
            </div>
          </div>
        ) : null}

        {unread && result.cliente === null ? null : (
          <ClientSection client={client} result={result} editable={pending} />
        )}

        <Notes observations={result.observacoes} />

        {result.tipo === "PEDIDO" && !unread ? (
          <section aria-label="Pedido" className="flex flex-col gap-4">
            <OrderDraftItems
              client={client}
              order={result.pedido}
              editable={pending}
              reviews={reviews}
              onReview={review}
              manualOrderHref={manualOrderHref(result)}
            />
            {pending &&
            result.pedido !== null &&
            result.pedido.temItemNoCatalogo ? (
              <ConfirmOrder
                client={client}
                result={result}
                reviews={reviews}
                onOrderOpened={onOrderOpened}
              />
            ) : null}
          </section>
        ) : null}

        {result.tipo === "CONTRATO" ? (
          <div className="flex flex-col gap-1">
            <p className="text-title-3 font-semibold">{CONTRACT_PROPOSAL}</p>
            {role === "VENDEDOR" ? (
              <p className="text-body text-muted">{CONTRACT_BY_MANAGER}</p>
            ) : null}
          </div>
        ) : null}

        {result.tipo === "OUTRO" ? (
          <p className="text-body">{OTHER_DOCUMENT}</p>
        ) : null}

        <AgentSteps steps={result.passos} />

        {discardable ? (
          <DiscardTriageAction client={client} triageId={result.id} />
        ) : null}
      </div>
    </div>
  );
}
