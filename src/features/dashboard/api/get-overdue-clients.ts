import type { ApiClient } from "@/shared/lib/api/create-client";

import { overdueClientListSchema } from "../types/dashboard";
import type { OverdueClientList } from "../types/dashboard";

export function getOverdueClients(
  client: ApiClient,
  vendedor: string | undefined,
): Promise<OverdueClientList> {
  return client.request("painel/clientes-em-atraso", {
    schema: overdueClientListSchema,
    params: { vendedor: vendedor || undefined },
  });
}
