import type { ApiClient } from "@/shared/lib/api/create-client";

import { substitutionSchema } from "../types/substitutions";
import type { NewSubstitution } from "../types/substitutions";

export function createSubstitution(client: ApiClient, body: NewSubstitution) {
  return client.request("substituicoes", {
    method: "POST",
    body,
    schema: substitutionSchema,
  });
}
