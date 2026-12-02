import type { ApiClient } from "@/shared/lib/api/create-client";

import { productPageSchema } from "../types/orders";
import type { ProductPage } from "../types/orders";

// Active products whose description or code contains the term (BACK-06).
// Only the first page: the screen shows at most 8 results.
export function searchProducts(
  client: ApiClient,
  busca: string,
): Promise<ProductPage> {
  return client.request("produtos", {
    schema: productPageSchema,
    params: { busca, pagina: 1 },
  });
}
