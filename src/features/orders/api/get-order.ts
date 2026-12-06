import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";

import { orderSchema } from "../types/orders";
import type { Order } from "../types/orders";

// An order outside the user's portfolio answers 404, like a missing one
// (RN-08), and an address without a valid id answers 400: for the screen all
// of them are "not found", a normal answer.
export async function getOrder(
  client: ApiClient,
  id: string,
): Promise<Order | null> {
  try {
    return await client.request(`pedidos/${encodeURIComponent(id)}`, {
      schema: orderSchema,
    });
  } catch (error) {
    if (
      error instanceof ApiError &&
      (error.status === 404 || error.status === 400)
    ) {
      return null;
    }

    throw error;
  }
}
