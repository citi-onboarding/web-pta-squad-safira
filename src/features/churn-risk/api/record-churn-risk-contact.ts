import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";

import {
  churnRiskContactProblemSchema,
  churnRiskListItemSchema,
} from "../types/churn-risk";
import type { ChurnRiskListItem } from "../types/churn-risk";

export type ContactResult =
  | { kind: "recorded"; item: ChurnRiskListItem }
  | { kind: "already-recorded" }
  | { kind: "outdated" };

// POST /clientes-em-risco/{riscoId}/contato (S3T05, sales manager only), no
// body. The two 409 codes and a 404 are answers the page explains; a 404
// means the risk left the list, like RISCO_DESATUALIZADO. Anything else is
// thrown.
export async function recordChurnRiskContact(
  client: ApiClient,
  riscoId: string,
): Promise<ContactResult> {
  try {
    const item = await client.request(
      `clientes-em-risco/${encodeURIComponent(riscoId)}/contato`,
      { method: "POST", schema: churnRiskListItemSchema },
    );
    return { kind: "recorded", item };
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status === 404) {
        return { kind: "outdated" };
      }
      const problem = churnRiskContactProblemSchema.safeParse(error.body);
      if (problem.success) {
        return problem.data.codigo === "CONTATO_JA_REGISTRADO"
          ? { kind: "already-recorded" }
          : { kind: "outdated" };
      }
    }
    throw error;
  }
}
