import type { ApiClient } from "@/shared/lib/api/create-client";

import { substitutionListSchema } from "../types/substitutions";

export function listSubstitutions(client: ApiClient) {
  return client.request("substituicoes", { schema: substitutionListSchema });
}
