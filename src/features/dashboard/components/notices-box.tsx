import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { TriangleAlert } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

import { Banner } from "@/shared/components/ui/banner";
import { Button, ButtonLink } from "@/shared/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { ErrorState } from "@/shared/components/ui/error-state";
import { LoadingState } from "@/shared/components/ui/loading-state";
import { StatusChip } from "@/shared/components/ui/status-chip";
import type { ApiClient } from "@/shared/lib/api/create-client";
import type { ContractListItem } from "@/shared/lib/contract-list";
import { CONTRACTS_KEY } from "@/shared/lib/contract-list";
import { formatDate } from "@/shared/lib/format-date";
import { formatMoney } from "@/shared/lib/format-money";
import type { OrderWaitingForFinance } from "@/shared/lib/notices";
import { NOTICES_KEY, noticesQueryOptions } from "@/shared/lib/notices";

import { markNoticeHandled, noticeProblem } from "../api/mark-notice-handled";
import type { NoticeProblem } from "../api/mark-notice-handled";
import {
  BLOCKING_WARNING,
  CANCEL,
  CONFIRM,
  CONTRACT_WITHOUT_NOTICE,
  LOADING_NOTICES,
  MARK_HANDLED,
  MARK_HANDLED_FAILED,
  markHandledQuestion,
  NOTICE_ALREADY_HANDLED,
  NOTICES,
  NOTICES_FAILED,
  noticeCount,
  OPEN_ORDER,
  WAITING_FOR_FINANCE,
} from "../types/dashboard-messages";

const PROBLEM_MESSAGES: Record<NoticeProblem, string> = {
  AVISO_JA_TRATADO: NOTICE_ALREADY_HANDLED,
  CONTRATO_SEM_AVISO: CONTRACT_WITHOUT_NOTICE,
};

function statusText(contract: ContractListItem): string {
  return contract.situacao === "AVISAR"
    ? `Avisar até ${formatDate(contract.dataLimiteAviso)}`
    : `Prazo de aviso vencido em ${formatDate(contract.dataLimiteAviso)}`;
}

function ContractNotice({
  contract,
  asking,
  pending,
  onAsk,
  onConfirm,
  onCancel,
}: {
  contract: ContractListItem;
  asking: boolean;
  pending: boolean;
  onAsk: () => void;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const questionId = useId();
  const questionRef = useRef<HTMLParagraphElement>(null);
  const markRef = useRef<HTMLButtonElement>(null);
  const wasAsking = useRef(false);

  // The question takes the focus; closing it gives the focus back.
  useEffect(() => {
    if (asking) {
      questionRef.current?.focus();
    } else if (wasAsking.current) {
      markRef.current?.focus();
    }
    wasAsking.current = asking;
  }, [asking]);

  return (
    <li className="flex flex-col gap-2 py-3">
      <div className="flex flex-col gap-0.5">
        <span className="font-semibold">{contract.cliente.razaoSocial}</span>
        <span className="text-body text-muted">
          {`Contrato ${contract.numero} · ${statusText(contract)}`}
        </span>
        <span className="text-caption">{BLOCKING_WARNING}</span>
      </div>
      {asking ? (
        <div
          role="group"
          aria-labelledby={questionId}
          className="flex flex-col gap-3 rounded-tile border border-foreground px-4 py-3"
        >
          <p
            id={questionId}
            ref={questionRef}
            tabIndex={-1}
            className="text-body font-semibold outline-none"
          >
            {markHandledQuestion(contract.numero)}
          </p>
          <div className="flex flex-wrap gap-3">
            <Button loading={pending} onClick={onConfirm}>
              {CONFIRM}
            </Button>
            <Button variant="secondary" disabled={pending} onClick={onCancel}>
              {CANCEL}
            </Button>
          </div>
        </div>
      ) : (
        <Button
          ref={markRef}
          variant="secondary"
          className="self-start"
          onClick={onAsk}
        >
          {MARK_HANDLED}{" "}
          <span className="sr-only">{`o aviso do contrato ${contract.numero}`}</span>
        </Button>
      )}
    </li>
  );
}

function OrderNotice({ order }: { order: OrderWaitingForFinance }) {
  return (
    <li className="flex flex-col gap-2 py-3">
      <StatusChip
        status="AGUARDANDO_FINANCEIRO"
        label={WAITING_FOR_FINANCE}
        className="self-start"
      />
      <div className="flex flex-col gap-0.5">
        <span className="font-semibold">{order.cliente.razaoSocial}</span>
        <span className="text-body text-muted">{`Vendedor: ${order.vendedor.nome}`}</span>
        <span className="text-body tabular-nums">
          {formatMoney(order.totalCentavos)}
        </span>
      </div>
      <ButtonLink
        to={`/pedidos/${order.id}`}
        variant="secondary"
        className="self-start"
      >
        {OPEN_ORDER}{" "}
        <span className="sr-only">{`o pedido ${String(order.numero)}`}</span>
      </ButtonLink>
    </li>
  );
}

// E03: the contracts that need notice and the orders waiting for finance.
export function NoticesBox({ client }: { client: ApiClient }) {
  const queryClient = useQueryClient();
  const notices = useQuery(noticesQueryOptions(client, true));
  const [asking, setAsking] = useState<string | null>(null);

  // After a mark, or a refusal that says the notice changed on the server,
  // the box, the menu count, and the contract list read again.
  function readAgain() {
    setAsking(null);
    void queryClient.invalidateQueries({ queryKey: NOTICES_KEY });
    void queryClient.invalidateQueries({ queryKey: CONTRACTS_KEY });
  }

  const mark = useMutation({
    mutationFn: (contractId: string) => markNoticeHandled(client, contractId),
    onSuccess: readAgain,
    onError: (error) => {
      if (noticeProblem(error) !== null) {
        readAgain();
      }
    },
  });

  if (notices.data === undefined) {
    return notices.isError && !notices.isFetching ? (
      <ErrorState
        message={NOTICES_FAILED}
        onRetry={() => void notices.refetch()}
        className="py-4"
      />
    ) : (
      <LoadingState label={LOADING_NOTICES} className="py-4" />
    );
  }

  const { contratos, pedidos } = notices.data;
  const total = contratos.length + pedidos.length;
  const problem = mark.isError ? noticeProblem(mark.error) : null;
  const failure = mark.isError ? (
    <Banner tone="error">
      {problem ? PROBLEM_MESSAGES[problem] : MARK_HANDLED_FAILED}
    </Banner>
  ) : null;
  // A refusal of the last notice still says why, though the box is empty.
  if (total === 0) {
    return failure;
  }

  return (
    <Card aria-label={NOTICES} className="border-primary">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TriangleAlert aria-hidden="true" className="size-5 shrink-0" />
          {noticeCount(total)}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {failure}
        <ul className="flex flex-col divide-y">
          {contratos.map((contract) => (
            <ContractNotice
              key={contract.id}
              contract={contract}
              asking={asking === contract.id}
              pending={mark.isPending}
              onAsk={() => {
                mark.reset();
                setAsking(contract.id);
              }}
              onConfirm={() => {
                mark.mutate(contract.id);
              }}
              onCancel={() => {
                mark.reset();
                setAsking(null);
              }}
            />
          ))}
          {pedidos.map((order) => (
            <OrderNotice key={order.id} order={order} />
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
