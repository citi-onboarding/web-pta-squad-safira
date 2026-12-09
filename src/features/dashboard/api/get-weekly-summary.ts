import type { ApiClient } from "@/shared/lib/api/create-client";

import { weeklySummarySchema } from "../types/dashboard";
import type { WeeklySummary } from "../types/dashboard";

export function getWeeklySummary(
  client: ApiClient,
  data: string | undefined,
): Promise<WeeklySummary> {
  return client.request("painel/semana", {
    schema: weeklySummarySchema,
    params: { data },
  });
}
