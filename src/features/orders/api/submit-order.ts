import type { ApiClient } from "@/shared/lib/api/create-client";

import type { Order, SubmissionProblem } from "../types/orders";

// The server may take up to 2 minutes with the ERP's retries; the client's
// default limit is 10 s.
export const SUBMIT_TIMEOUT_MS = 150_000;

export type SubmitOrderBody = { totalConfirmadoCentavos?: number };

export type SubmissionResult =
  | { kind: "sent"; order: Order }
  | { kind: "refused"; problem: SubmissionProblem };

// Red: not implemented yet.
export function submitOrder(
  client: ApiClient,
  id: string,
  body: SubmitOrderBody = {},
): Promise<SubmissionResult> {
  void client;
  void id;
  void body;
  return Promise.reject(new Error("Not implemented"));
}
