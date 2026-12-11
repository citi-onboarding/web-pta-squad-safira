import type { ApiClient } from "@/shared/lib/api/create-client";

import { substitutionSalespeopleSchema } from "../types/substitutions";

export function listSubstitutionSalespeople(client: ApiClient) {
  return client.request("substituicoes/vendedores", {
    schema: substitutionSalespeopleSchema,
  });
}
