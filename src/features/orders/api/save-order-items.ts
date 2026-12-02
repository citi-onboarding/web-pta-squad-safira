/* eslint-disable @typescript-eslint/no-unused-vars -- Red-phase skeleton, replaced in Green. */
import type { ApiClient } from "@/shared/lib/api/create-client";

import type { Order, OrderItemLine } from "../types/orders";

export function saveOrderItems(
  _client: ApiClient,
  _id: string,
  _itens: readonly OrderItemLine[],
): Promise<Order> {
  return Promise.reject(new Error("Not implemented"));
}
