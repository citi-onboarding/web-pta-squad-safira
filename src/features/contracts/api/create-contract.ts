import type { ApiClient } from "@/shared/lib/api/create-client";

import { contractDetailSchema } from "../types/contracts";
import type { ContractDetail, CreateContract } from "../types/contracts";

export function createContract(
  client: ApiClient,
  body: CreateContract,
): Promise<ContractDetail> {
  return client.request("contratos", {
    method: "POST",
    body,
    schema: contractDetailSchema,
  });
}
