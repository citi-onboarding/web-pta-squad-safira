/* eslint-disable @typescript-eslint/no-unused-vars -- Red-phase skeleton, replaced in Green. */
import type { ApiClient } from "@/shared/lib/api/create-client";

import type { Order } from "../types/orders";

export function openOrderDraft(
  _client: ApiClient,
  _clienteId: string,
): Promise<Order> {
  return Promise.reject(new Error("Not implemented"));
}
