import type { ApiClient } from "@/shared/lib/api/create-client";

import { contractListSchema } from "../types/dashboard";
import type { ContractList } from "../types/dashboard";

export function getContracts(client: ApiClient): Promise<ContractList> {
  return client.request("contratos", { schema: contractListSchema });
}
