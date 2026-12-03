import { parseAbsolute } from "@/shared/lib/datetime";

import type { Order, OrderStatus } from "./orders";

// After this long in ENVIANDO the screen offers to send again.
export const SENDING_TOO_LONG_MS = 3 * 60_000;

// The API refuses item changes in these statuses: a retry must send the same
// items with the same submission key (BACK-08).
const LOCKED_STATUSES: readonly OrderStatus[] = ["ENVIANDO", "ERRO_DE_ENVIO"];

export function isLockedBySubmission(status: OrderStatus): boolean {
  return LOCKED_STATUSES.includes(status);
}

// When the order last entered ENVIANDO: the history lists the newest change
// first, so the first such entry is the latest.
export function sendingSince(order: Order): number {
  const entry = order.historico.find((change) => change.para === "ENVIANDO");
  return parseAbsolute(entry?.em ?? order.atualizadoEm);
}
