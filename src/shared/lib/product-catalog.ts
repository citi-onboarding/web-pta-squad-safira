import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";

import type { ApiClient } from "@/shared/lib/api/create-client";

// The active product catalog of GET /produtos, read by the order screen and
// the triage review (ADR-003). Copied from openapi.json of
// backend-pta-squad-safira; keep in sync with it.
export const productListItemSchema = z.object({
  id: z.uuid(),
  codigoErp: z.string(),
  descricao: z.string(),
  categoria: z.string(),
  unidade: z.string(),
  precoTabelaCentavos: z.int().min(0),
});

export const productPageSchema = z.object({
  itens: z.array(productListItemSchema),
  total: z.int().min(0),
  pagina: z.int().min(1),
  tamanhoPagina: z.int().min(1),
});

export type ProductListItem = z.infer<typeof productListItemSchema>;
export type ProductPage = z.infer<typeof productPageSchema>;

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

// The whole catalog, loaded once and shared by every screen that searches it.
export function productCatalogQueryOptions(client: ApiClient) {
  return queryOptions({
    queryKey: ["orders", "products"] as const,
    queryFn: () => getProductCatalog(client),
    staleTime: 60_000,
    // The loader retries an inconsistent snapshot. Oversized catalogs require
    // a change on the server, so repeating their first page doesn't help.
    retry: false,
  });
}
