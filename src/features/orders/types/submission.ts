import { parseAbsolute } from "@/shared/lib/datetime";

import type { Order, OrderStatus, SubmissionProblem } from "./orders";

export type SubmissionOutcome =
  | { kind: "refused"; problem: SubmissionProblem }
  // No submission code and the order can still be edited.
  | { kind: "failed" }
  // No submission code, and the order could not be read again either.
  | { kind: "unconfirmed" };

// The products of a PRODUTO_INDISPONIVEL refusal that are still among the
// order's items, matched by ERP code.
export function unavailableInOrder(
  problem: SubmissionProblem,
  order: Order,
): { produto: string; descricao: string }[] {
  if (problem.codigo !== "PRODUTO_INDISPONIVEL") {
    return [];
  }
  const codes = new Set(order.itens.map((item) => item.codigoErp));
  return problem.produtos.filter((product) => codes.has(product.produto));
}

// The statuses with a send still ahead, so the only ones an expired contract
// matters to.
const CONTRACT_WARNING_STATUSES: readonly OrderStatus[] = [
  "RASCUNHO",
  "BLOQUEADO_POR_CREDITO",
  "ERRO_DE_ENVIO",
];

// The date the order warns about, or null when it shows no contract warning.
export function contractWarningDate(order: Order): string | null {
  return CONTRACT_WARNING_STATUSES.includes(order.status)
    ? order.cliente.contratoVencidoEm
    : null;
}

// After this long in ENVIANDO the screen offers to send again.
export const SENDING_TOO_LONG_MS = 3 * 60_000;

// The API refuses item changes in these statuses: a retry must send the same
// items with the same submission key (BACK-08).
const LOCKED_STATUSES: readonly OrderStatus[] = ["ENVIANDO", "ERRO_DE_ENVIO"];

export function isLockedBySubmission(status: OrderStatus): boolean {
  return LOCKED_STATUSES.includes(status);
}

// When the order last entered ENVIANDO: the most recent such change by date,
// whatever order the history is listed in.
export function sendingSince(order: Order): number {
  const times = order.historico
    .filter((change) => change.para === "ENVIANDO")
    .map((change) => parseAbsolute(change.em));
  return times.length > 0
    ? Math.max(...times)
    : parseAbsolute(order.atualizadoEm);
}
