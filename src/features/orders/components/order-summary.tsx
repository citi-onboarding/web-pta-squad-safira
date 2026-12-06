import { Banner } from "@/shared/components/ui/banner";
import { useId } from "react";

import { Button } from "@/shared/components/ui/button";
import { FieldMessage } from "@/shared/components/ui/field-message";
import { UsageBar } from "@/shared/components/ui/usage-bar";
import { cn } from "@/shared/lib/cn";
import { formatMoney } from "@/shared/lib/format-money";

import {
  OVER_LIMIT,
  RECALCULATED,
  SEND_TO_ERP,
  SENDING,
  UNBILLED_ORDERS,
} from "../types/order-messages";
import type { Order } from "../types/orders";

type OrderSummaryProps = {
  order: Order;
  // Why "Enviar ao ERP" is disabled; null when it may be pressed.
  sendBlockedBy: string | null;
  onSend: () => void;
  onExit: () => void;
  exiting: boolean;
  // Why "Salvar rascunho e sair" did not leave; null otherwise.
  exitBlockedBy: string | null;
  // The order is being sent: "Enviar ao ERP" shows it and nothing else runs.
  sending?: boolean;
  // The order is locked by its submission: leaving has nothing to save.
  exitDisabled?: boolean;
};

// The fixed box of the prototype. Every number is the server's (BACK-06):
// the screen never adds or subtracts amounts.
export function OrderSummary({
  order,
  sendBlockedBy,
  onSend,
  onExit,
  exiting,
  exitBlockedBy,
  sending = false,
  exitDisabled = false,
}: OrderSummaryProps) {
  const exitMessageId = useId();
  const available = order.credito.limiteDisponivelCentavos;
  const after = order.disponivelAposPedidoCentavos;
  const over = after < 0;

  return (
    <section
      aria-label="Resumo do pedido"
      className="flex flex-col gap-4 rounded-tile border bg-surface p-4"
    >
      <div>
        <p className="text-caption font-semibold text-muted">Cliente</p>
        <p className="text-body">
          <span className="font-semibold">{order.cliente.razaoSocial}</span>{" "}
          <span className="text-caption text-muted tabular-nums">
            {order.cliente.codigoErp}
          </span>
        </p>
      </div>

      <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-body">
        {/* BACK-07: already deducted from the available limit below. */}
        <dt className="text-muted">
          <span aria-hidden="true">− </span>
          <span>{UNBILLED_ORDERS}</span>
        </dt>
        <dd className="text-right text-muted tabular-nums">
          {formatMoney(order.credito.pedidosNaoFaturadosCentavos)}
        </dd>
        <dt>Limite disponível</dt>
        <dd className="text-right tabular-nums">{formatMoney(available)}</dd>
        <dt className="font-bold">Total do pedido</dt>
        <dd className="text-right font-bold tabular-nums">
          {formatMoney(order.totalCentavos)}
        </dd>
        <dt>Disponível após o pedido</dt>
        <dd
          className={cn(
            "text-right tabular-nums",
            over && "font-bold text-danger",
          )}
        >
          {formatMoney(after)}
        </dd>
      </dl>

      <div className="flex flex-col gap-1">
        <UsageBar used={order.totalCentavos} available={available} />
        <p className="text-caption text-muted">{RECALCULATED}</p>
      </div>

      {over ? <Banner tone="error">{OVER_LIMIT}</Banner> : null}

      <div className="flex flex-col gap-2">
        <Button
          disabled={sendBlockedBy !== null}
          loading={sending}
          onClick={onSend}
        >
          {sending ? SENDING : SEND_TO_ERP}
        </Button>
        {sending || sendBlockedBy === null ? null : (
          <p className="text-caption text-muted">{sendBlockedBy}</p>
        )}
        <Button
          variant="secondary"
          loading={exiting}
          disabled={exitDisabled}
          aria-describedby={exitBlockedBy === null ? undefined : exitMessageId}
          onClick={onExit}
        >
          Salvar rascunho e sair
        </Button>
        {exitBlockedBy === null ? null : (
          <FieldMessage id={exitMessageId}>{exitBlockedBy}</FieldMessage>
        )}
      </div>
    </section>
  );
}
