import type { ApiClient } from "@/shared/lib/api/create-client";

import { overdueReceivablesSchema } from "../types/dashboard";
import type { OverdueReceivable } from "../types/dashboard";

export async function getOverdueReceivables(
  client: ApiClient,
  clientId: string,
): Promise<OverdueReceivable[]> {
  const profile = await client.request(
    `clientes/${encodeURIComponent(clientId)}`,
    { schema: overdueReceivablesSchema },
  );
  return profile.titulosVencidos;
}
