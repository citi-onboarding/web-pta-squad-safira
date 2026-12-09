import { z } from "zod";

import type { ApiClient } from "@/shared/lib/api/create-client";

// POST /users/{id}/redefinir-senha (BACK-01): 204 without content.
export async function resetUserPassword(
  client: ApiClient,
  id: string,
  senha: string,
): Promise<void> {
  await client.request(`users/${encodeURIComponent(id)}/redefinir-senha`, {
    method: "POST",
    body: { senha },
    schema: z.undefined(),
  });
}
