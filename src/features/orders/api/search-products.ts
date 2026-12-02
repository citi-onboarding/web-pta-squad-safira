/* eslint-disable @typescript-eslint/no-unused-vars -- Red-phase skeleton, replaced in Green. */
import type { ApiClient } from "@/shared/lib/api/create-client";

import type { ProductPage } from "../types/orders";

export function searchProducts(
  _client: ApiClient,
  _busca: string,
): Promise<ProductPage> {
  return Promise.reject(new Error("Not implemented"));
}
