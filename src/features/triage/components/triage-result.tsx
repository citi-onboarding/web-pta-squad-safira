import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import type { ComponentType } from "react";
import { Link } from "react-router-dom";

import { Banner } from "@/shared/components/ui/banner";
import { Button, ButtonLink } from "@/shared/components/ui/button";
import { EmptyState } from "@/shared/components/ui/empty-state";
import { ErrorState } from "@/shared/components/ui/error-state";
import { LoadingState } from "@/shared/components/ui/loading-state";
import type { ApiClient } from "@/shared/lib/api/create-client";

import { contractReviewValues, proposalClient } from "../lib/contract-proposal";
import type { ContractProposalValues } from "../lib/contract-proposal";
import type { ItemReview, ItemReviews } from "../lib/order-review";
import { isNotFound } from "../lib/triage-problems";
import { triageQueryOptions } from "../queries/triage-query";
import {
  ALREADY_CONTRACT,
  ALREADY_ORDER,
  CHECK_CONTRACT,
  CONTRACT_ADDENDUM,
  CONTRACT_BY_MANAGER,
  CONTRACT_COMPUTED_END,
  CONTRACT_PROPOSAL,
  contractSummary,
  DISCARDED,
  OTHER_DOCUMENT,
  RESULT_FAILED,
  RESULT_LOADING,
  RESULT_NOT_FOUND,
  UNREAD_TEXT,
  UNREAD_TITLE,
} from "../types/triage-messages";
import type { TriageResult as TriageResultData } from "../types/triage";
import { AgentSteps } from "./agent-steps";
import { AlertBanners } from "./alert-banners";
import { ClientSection } from "./client-picker";
import { ConfirmOrder } from "./confirm-order";
import { DiscardTriageAction } from "./discard-triage-action";
import { DocumentPreview } from "./document-preview";
import { Notes } from "./notes";
import { OrderDraftItems } from "./order-draft-items";
import { ResultHeader } from "./result-header";

type TriageResultProps = {
  client: ApiClient;
  triageId: string;
  // The signed-in role; it only decides the contract texts.
  role: "VENDEDOR" | "GERENTE";
  onOrderOpened: (orderId: string, notice: string) => void;
  // The contract review the page composes (IA-04): it opens with the values
  // the proposal gives, and `onClose` closes it without saving.
  ContractReview: ComponentType<ContractReviewProps>;
};

export type ContractReviewProps = {
  values: ContractProposalValues;
  onClose: () => void;
  // The contract was saved: the triage reads its confirmed document again.
  onSaved: () => void;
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
  ContractReview,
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
      ContractReview={ContractReview}
    />
  );
}

type ResultViewProps = {
  client: ApiClient;
  result: TriageResultData;
  role: "VENDEDOR" | "GERENTE";
  onOrderOpened: (orderId: string, notice: string) => void;
  ContractReview: ComponentType<ContractReviewProps>;
};

function ResultView({
  client,
  result,
  role,
  onOrderOpened,
  ContractReview,
}: ResultViewProps) {
  const [reviews, setReviews] = useState<ItemReviews>({});
  const queryClient = useQueryClient();
  const [reviewingContract, setReviewingContract] = useState(false);
  const checkContractRef = useRef<HTMLButtonElement>(null);
  const pending = result.situacao === "AGUARDANDO_CONFIRMACAO";
  const unread = result.situacao === "ERRO";
  const proposal = result.tipo === "CONTRATO" ? result.contrato : null;
  const contractValues =
    pending && role === "GERENTE" ? contractReviewValues(result) : null;
  // The review's own "Descartar" is the only one while it is open.
  const discardable = (pending || unread) && !reviewingContract;

  function contractSaved() {
    void queryClient.invalidateQueries({
      queryKey: triageQueryOptions(client, result.id).queryKey,
    });
  }

  function closeContractReview() {
    setReviewingContract(false);
    requestAnimationFrame(() => checkContractRef.current?.focus());
  }

  function review(key: string, next: ItemReview | undefined) {
    setReviews((current) => ({ ...current, [key]: next }));
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="min-w-0 lg:sticky lg:top-20 lg:self-start">
        <DocumentPreview
          client={client}
          triageId={result.id}
          fileName={result.arquivo}
        />
      </div>

      <div className="flex min-w-0 flex-col gap-6">
        <ResultHeader result={result} />

        {result.situacao === "DESCARTADO" ? (
          <Banner tone="info">{DISCARDED}</Banner>
        ) : null}
        {result.situacao === "CONFIRMADO" ? (
          <Banner tone="info">
            <span className="flex flex-col gap-1">
              <span>
                {result.tipo === "CONTRATO" ? ALREADY_CONTRACT : ALREADY_ORDER}
              </span>
              <Link
                to={result.tipo === "CONTRATO" ? "/contratos" : "/pedidos"}
                className="font-semibold underline underline-offset-4"
              >
                {result.tipo === "CONTRATO" ? "Ver contratos" : "Ver pedidos"}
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
          <ClientSection
            client={client}
            result={result}
            editable={pending}
            reviews={reviews}
          />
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
          <section aria-label="Contrato" className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <p className="text-title-3 font-semibold">
                {proposal
                  ? `${CONTRACT_PROPOSAL} ${proposal.numero}`
                  : CONTRACT_PROPOSAL}
              </p>
              {proposal ? (
                <p className="text-body">
                  {contractSummary({
                    ...proposal,
                    cliente: proposalClient(result),
                  })}
                </p>
              ) : null}
              {role === "VENDEDOR" ? (
                <p className="text-body text-muted">{CONTRACT_BY_MANAGER}</p>
              ) : null}
            </div>
            {proposal ? (
              <div className="flex flex-col gap-2">
                <AlertBanners alerts={proposal.alertas} />
                {proposal.temAditivo ? (
                  <p className="text-body">{CONTRACT_ADDENDUM}</p>
                ) : null}
                {proposal.fimCalculadoPelaVigencia ? (
                  <p className="text-body">{CONTRACT_COMPUTED_END}</p>
                ) : null}
              </div>
            ) : null}
            {contractValues && reviewingContract ? (
              <ContractReview
                values={contractValues}
                onClose={closeContractReview}
                onSaved={contractSaved}
              />
            ) : null}
            {contractValues && !reviewingContract ? (
              <div>
                <Button
                  ref={checkContractRef}
                  onClick={() => {
                    setReviewingContract(true);
                  }}
                >
                  {CHECK_CONTRACT}
                </Button>
              </div>
            ) : null}
          </section>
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
