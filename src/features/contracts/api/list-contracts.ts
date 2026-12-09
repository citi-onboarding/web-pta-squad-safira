import type { ApiClient } from "@/shared/lib/api/create-client";

import { contractListSchema } from "../types/contracts";
import type { ContractList } from "../types/contracts";

// Every contract, nearest notice deadline first, with the status counts. The
// portal filters and pages them itself (design D2).
export function listContracts(client: ApiClient): Promise<ContractList> {
  return client.request("contratos", { schema: contractListSchema });
}
