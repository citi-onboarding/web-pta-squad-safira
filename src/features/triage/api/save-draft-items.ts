import type { ApiClient } from "@/shared/lib/api/create-client";

import { openedOrderSchema } from "../types/triage";
import type { OrderLine } from "../types/triage";

// Copies the reviewed items into the draft the document opened.
export async function saveDraftItems(
  client: ApiClient,
  orderId: string,
  itens: readonly OrderLine[],
): Promise<void> {
  await client.request(`pedidos/${encodeURIComponent(orderId)}/itens`, {
    method: "PUT",
    body: { itens },
    schema: openedOrderSchema,
  });
}
