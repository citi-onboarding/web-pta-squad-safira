import { Banner } from "@/shared/components/ui/banner";
import { Button } from "@/shared/components/ui/button";
import { ExpiredContractBanner } from "@/shared/components/ui/expired-contract-banner";
import { formatMoney } from "@/shared/lib/format-money";

import {
  CLIENT_BLOCKED,
  CLIENT_INACTIVE,
  CLIENT_NOT_IN_ERP,
  AVAILABLE_LIMIT,
  CREDIT_BARRED,
  EXCESS,
  ORDER_TOTAL,
  CREDIT_NOT_CHECKED,
  ORDER_WITHOUT_ITEMS,
  PRICES_NOT_CHECKED,
  REMOVE,
  DO_NOT_CLOSE,
  RETRY,
  RETRY_DOES_NOT_DUPLICATE,
  SEND_ERROR,
  SEND_ERROR_SUMMARY,
  SEND_FAILED,
  SEND_UNCONFIRMED,
  SENDING,
  SENDING_TOO_LONG,
  erpRefusedLockedMessage,
  erpRefusedMessage,
  removeProductLabel,
  submissionNotAllowedMessage,
  unavailableProductLabel,
  unavailableProductsMessage,
} from "../types/order-messages";
import type { Order, SubmissionProblem } from "../types/orders";
import { contractWarningDate, unavailableInOrder } from "../types/submission";
import type { SubmissionOutcome } from "../types/submission";

type SubmissionBannerProps = {
  order: Order;
  outcome: SubmissionOutcome | null;
  // A submission of this screen is waiting for its answer.
  sending: boolean;
  // The order has been in ENVIANDO for more than 3 minutes.
  tooLong: boolean;
  onRetry?: () => void;
  // Removes an item by its ERP code; without it, unavailable products are
  // listed with no button (the order page).
  onRemove?: (codigoErp: string) => void;
  // The items are locked, so they cannot be removed now.
  removeDisabled?: boolean;
};

type RemoveProps = Pick<SubmissionBannerProps, "onRemove" | "removeDisabled">;

function UnavailableProductsBanner({
  products,
  canSubmit,
  onRemove,
  removeDisabled = false,
  locked = false,
}: {
  products: { produto: string; descricao: string }[];
  canSubmit: boolean;
  // The order stays in ERRO_DE_ENVIO: nothing can be removed until a retry.
  locked?: boolean;
} & RemoveProps) {
  return (
    <Banner tone="error">
      <div className="flex flex-col gap-2">
        <p>
          {unavailableProductsMessage(products.length, canSubmit && !locked)}
        </p>
        <ul className="flex flex-col gap-2 font-normal text-foreground">
          {products.map((product) => (
            <li
              key={product.produto}
              className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1"
            >
              <span>
                {unavailableProductLabel(product.descricao, product.produto)}
              </span>
              {onRemove && !locked ? (
                <Button
                  variant="secondary"
                  className="min-h-11"
                  aria-label={removeProductLabel(product.descricao)}
                  disabled={removeDisabled}
                  onClick={() => {
                    onRemove(product.produto);
                  }}
                >
                  {REMOVE}
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      </div>
    </Banner>
  );
}

function RetryButton({ onRetry }: { onRetry: () => void }) {
  return (
    <Button variant="secondary" onClick={onRetry}>
      {RETRY}
    </Button>
  );
}

function SendingBanner({
  tooLong,
  onRetry,
}: {
  tooLong: boolean;
  onRetry?: () => void;
}) {
  return (
    <Banner tone="info">
      <div className="flex flex-col gap-2">
        <p>{SENDING}</p>
        {onRetry && <p className="font-normal">{DO_NOT_CLOSE}</p>}
        {tooLong ? (
          <div className="flex flex-wrap items-center gap-3">
            <p>{SENDING_TOO_LONG}</p>
            {onRetry && <RetryButton onRetry={onRetry} />}
          </div>
        ) : null}
      </div>
    </Banner>
  );
}

function SendErrorBanner({ onRetry }: { onRetry?: () => void }) {
  return (
    <Banner tone="error">
      <div className="flex flex-col gap-2">
        <p>{onRetry ? SEND_ERROR : SEND_ERROR_SUMMARY}</p>
        {onRetry && (
          <div className="flex flex-wrap items-center gap-3">
            <RetryButton onRetry={onRetry} />
            <p className="font-normal text-foreground">
              {RETRY_DOES_NOT_DUPLICATE}
            </p>
          </div>
        )}
      </div>
    </Banner>
  );
}

// JA_EM_ENVIO is told by the order's status, and PRECOS_MUDARAM by the price
// dialog.
function hasOwnMessage(problem: SubmissionProblem): boolean {
  return !["JA_EM_ENVIO", "PRECOS_MUDARAM"].includes(problem.codigo);
}

const CLIENT_MESSAGES = {
  BLOQUEADO: CLIENT_BLOCKED,
  INATIVO: CLIENT_INACTIVE,
  NAO_ENCONTRADO: CLIENT_NOT_IN_ERP,
} as const;

// The message of a refusal, chosen by its code.
function RefusalBanner({
  order,
  problem,
  onRetry,
  onRemove,
  removeDisabled,
  locked = false,
}: {
  order: Order;
  problem: SubmissionProblem;
  onRetry?: () => void;
  locked?: boolean;
} & RemoveProps) {
  switch (problem.codigo) {
    case "CREDITO_INSUFICIENTE":
      return (
        <Banner tone="error">
          <div className="flex flex-col gap-2">
            <p>{CREDIT_BARRED}</p>
            <dl className="grid grid-cols-[auto_auto] justify-start gap-x-4 gap-y-1 font-normal text-foreground tabular-nums">
              <dt>{AVAILABLE_LIMIT}</dt>
              <dd>{formatMoney(problem.credito.limiteDisponivelCentavos)}</dd>
              <dt>{ORDER_TOTAL}</dt>
              <dd>{formatMoney(problem.totalCentavos)}</dd>
              <dt className="font-semibold">{EXCESS}</dt>
              <dd className="font-semibold">
                {formatMoney(problem.excedenteCentavos)}
              </dd>
            </dl>
          </div>
        </Banner>
      );
    case "CLIENTE_NAO_ATIVO":
      return (
        <Banner tone="error">{CLIENT_MESSAGES[problem.statusCliente]}</Banner>
      );
    case "ERP_RECUSOU":
      return (
        <Banner tone="error">
          {locked
            ? erpRefusedLockedMessage(problem.motivo)
            : erpRefusedMessage(problem.motivo)}
        </Banner>
      );
    case "ERRO_DE_ENVIO":
      return <SendErrorBanner onRetry={onRetry} />;
    case "CREDITO_NAO_CONFERIDO":
      return <Banner tone="error">{CREDIT_NOT_CHECKED}</Banner>;
    case "PRECOS_NAO_CONFERIDOS":
      return <Banner tone="error">{PRICES_NOT_CHECKED}</Banner>;
    case "PRODUTO_INDISPONIVEL":
      return (
        <UnavailableProductsBanner
          products={unavailableInOrder(problem, order)}
          canSubmit={onRetry !== undefined}
          onRemove={onRemove}
          removeDisabled={removeDisabled}
          locked={locked}
        />
      );
    case "CONTRATO_VENCIDO":
      // The order read again usually warns already; one warning is enough.
      return contractWarningDate(order) === null ? (
        <ExpiredContractBanner date={problem.contratoVencidoEm} />
      ) : null;
    case "PEDIDO_SEM_ITENS":
      return <Banner tone="error">{ORDER_WITHOUT_ITEMS}</Banner>;
    case "ENVIO_NAO_PERMITIDO":
      return (
        <Banner tone="error">
          {submissionNotAllowedMessage(problem.statusPedido)}
        </Banner>
      );
    default:
      return null;
  }
}

// What the screen says about the submission: the send in progress, the
// outcome of the latest send, or the state of the order's status.
export function SubmissionBanner({
  order,
  outcome,
  sending,
  tooLong,
  onRetry,
  onRemove,
  removeDisabled,
}: SubmissionBannerProps) {
  if (sending) {
    return <SendingBanner tooLong={false} onRetry={onRetry} />;
  }
  if (outcome?.kind === "failed") {
    return <Banner tone="error">{SEND_FAILED}</Banner>;
  }
  if (outcome?.kind === "unconfirmed") {
    return (
      <Banner tone="error">
        <div className="flex flex-wrap items-center gap-3">
          <p>{SEND_UNCONFIRMED}</p>
          {onRetry && <RetryButton onRetry={onRetry} />}
        </div>
      </Banner>
    );
  }
  if (outcome?.kind === "refused" && hasOwnMessage(outcome.problem)) {
    // After an inconclusive reconciliation the refusal leaves the order in
    // ERRO_DE_ENVIO with its items locked (BACK-08): the refusal says what
    // happened, and the retry stays on screen as the way forward.
    const locked =
      order.status === "ERRO_DE_ENVIO" &&
      outcome.problem.codigo !== "ERRO_DE_ENVIO" &&
      outcome.problem.codigo !== "ENVIO_NAO_PERMITIDO";
    const refusal = (
      <RefusalBanner
        order={order}
        problem={outcome.problem}
        onRetry={onRetry}
        onRemove={onRemove}
        removeDisabled={removeDisabled}
        locked={locked}
      />
    );
    if (locked) {
      return (
        <div className="flex flex-col gap-3">
          {refusal}
          <SendErrorBanner onRetry={onRetry} />
        </div>
      );
    }
    return refusal;
  }
  if (order.status === "ENVIANDO") {
    return <SendingBanner tooLong={tooLong} onRetry={onRetry} />;
  }
  if (order.status === "ERRO_DE_ENVIO") {
    return <SendErrorBanner onRetry={onRetry} />;
  }
  return null;
}
