import type { ApiClient } from "@/shared/lib/api/create-client";

import { openedOrderSchema } from "../types/triage";

// Opens a new empty draft for the client from the document, which the server
// marks as confirmed (IA-03). Only the order id is read.
export function openOrderFromDocument(
  client: ApiClient,
  body: { clienteId: string; documentoId: string },
): Promise<{ id: string }> {
  return client.request("pedidos", {
    method: "POST",
    body,
    schema: openedOrderSchema,
  });
}
