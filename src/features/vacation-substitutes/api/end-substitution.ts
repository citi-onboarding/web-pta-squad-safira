import { z } from "zod";

import type { ApiClient } from "@/shared/lib/api/create-client";

// 204: no body.
export function endSubstitution(client: ApiClient, id: string) {
  return client.request(`substituicoes/${encodeURIComponent(id)}/encerrar`, {
    method: "POST",
    schema: z.undefined(),
  });
}
