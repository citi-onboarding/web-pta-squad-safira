import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";

import { orderSchema, submissionProblemSchema } from "../types/orders";
import type { Order, SubmissionProblem } from "../types/orders";

// The server may take up to 2 minutes with the ERP's retries; the client's
// default limit is 10 s.
export const SUBMIT_TIMEOUT_MS = 150_000;

export type SubmitOrderBody = { totalConfirmadoCentavos?: number };

export type SubmissionResult =
  | { kind: "sent"; order: Order }
  | { kind: "refused"; problem: SubmissionProblem };

// Sends the order to the ERP (BACK-08). A refusal with a submission code is
// an answer the screen shows; any other failure, a time limit included, is
// thrown, because the order may already be in the ERP.
export async function submitOrder(
  client: ApiClient,
  id: string,
  body: SubmitOrderBody = {},
): Promise<SubmissionResult> {
  try {
    const order = await client.request(
      `pedidos/${encodeURIComponent(id)}/enviar`,
      {
        method: "POST",
        body,
        schema: orderSchema,
        timeoutMs: SUBMIT_TIMEOUT_MS,
      },
    );
    return { kind: "sent", order };
  } catch (error) {
    if (error instanceof ApiError) {
      const problem = submissionProblemSchema.safeParse(error.body);
      if (problem.success) {
        return { kind: "refused", problem: problem.data };
      }
    }
    throw error;
  }
}
