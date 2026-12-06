import type { ApiClient } from "@/shared/lib/api/create-client";

import { productPageSchema } from "../types/orders";
import type { ProductListItem } from "../types/orders";

// The same page limit as the client portfolio (ADR-002). The API answers 20
// products per page and 100 requests per minute, so 50 pages are 1,000
// products: one load leaves room for the rest of the screen, and a repeated
// load at the limit uses all of it.
const MAX_CATALOG_PAGES = 50;

function getPage(client: ApiClient, pagina: number) {
  return client.request("produtos", {
    schema: productPageSchema,
    params: { pagina },
  });
}

async function loadOnce(client: ApiClient): Promise<ProductListItem[] | null> {
  const first = await getPage(client, 1);
  const pageCount = Math.ceil(first.total / first.tamanhoPagina);
  if (pageCount > MAX_CATALOG_PAGES) {
    throw new Error(
      "The active product catalog exceeds the browser search limit.",
    );
  }

  const remainingPages = await Promise.all(
    Array.from({ length: Math.max(0, pageCount - 1) }, (_, index) =>
      getPage(client, index + 2),
    ),
  );
  const pages = [first, ...remainingPages];
  const consistent = pages.every(
    (page, index) =>
      page.pagina === index + 1 &&
      page.total === first.total &&
      page.tamanhoPagina === first.tamanhoPagina,
  );
  if (!consistent) {
    return null;
  }

  const byId = new Map<string, ProductListItem>();
  for (const { itens } of pages) {
    for (const product of itens) {
      if (!byId.has(product.id)) {
        byId.set(product.id, product);
      }
    }
  }
  return byId.size === first.total ? [...byId.values()] : null;
}

export async function getProductCatalog(
  client: ApiClient,
): Promise<ProductListItem[]> {
  const products = (await loadOnce(client)) ?? (await loadOnce(client));
  if (products === null) {
    throw new Error("The active product catalog changed while it was loading.");
  }
  return products;
}
