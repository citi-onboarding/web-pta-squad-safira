import { z } from "zod";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";

// The answer is the contract's detail; no screen reads it, so only its id is
// checked.
const markedSchema = z.object({ id: z.string() });

export function markNoticeHandled(
  client: ApiClient,
  contractId: string,
): Promise<unknown> {
  return client.request(
    `contratos/${encodeURIComponent(contractId)}/aviso-tratado`,
    { method: "POST", schema: markedSchema },
  );
}

const noticeProblemSchema = z.object({
  codigo: z.enum(["AVISO_JA_TRATADO", "CONTRATO_SEM_AVISO"]),
});

export type NoticeProblem = z.infer<typeof noticeProblemSchema>["codigo"];

// The refusal by its `codigo`, never by its text; `null` for any other
// failure.
export function noticeProblem(error: unknown): NoticeProblem | null {
  if (!(error instanceof ApiError) || error.status !== 409) {
    return null;
  }
  const problem = noticeProblemSchema.safeParse(error.body);
  return problem.success ? problem.data.codigo : null;
}
