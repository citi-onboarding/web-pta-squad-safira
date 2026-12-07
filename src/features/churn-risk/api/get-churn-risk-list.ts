import type { ApiClient } from "@/shared/lib/api/create-client";

import { churnRiskListSchema } from "../types/churn-risk";
import type { ChurnRiskListFilters, ChurnRiskList } from "../types/churn-risk";

// GET /clientes-em-risco (S3T05): the high and medium risks of the latest
// calculation, in the server's order. The server decides the portfolio from
// the session (RN-08); only the filters in use are sent, because the
// contract answers 400 to any other parameter.
export function getChurnRiskList(
  client: ApiClient,
  filters: ChurnRiskListFilters,
): Promise<ChurnRiskList> {
  return client.request("clientes-em-risco", {
    schema: churnRiskListSchema,
    params: {
      vendedor: filters.vendedor || undefined,
      segmento: filters.segmento || undefined,
    },
  });
}
