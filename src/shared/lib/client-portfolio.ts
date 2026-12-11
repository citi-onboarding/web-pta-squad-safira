import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";

import type { ApiClient } from "@/shared/lib/api/create-client";

// The client portfolio of GET /clientes, shared by the client list and the
// contract review form. Copied from the BACK-05 contract: openapi.json of
// backend-pta-squad-safira, branch feat/customersApi, commit b4c889c. Keep in
// sync with it.

export const clientStatusSchema = z.enum(["ATIVO", "BLOQUEADO", "INATIVO"]);

export const portfolioClientSchema = z.object({
  id: z.uuid(),
  codigoErp: z.string(),
  razaoSocial: z.string(),
  cnpj: z.string(),
  cidade: z.string(),
  uf: z.string(),
  status: clientStatusSchema,
  codigoVendedor: z.string(),
  vendedorNome: z.string().nullable(),
  limiteDisponivelCentavos: z.int(),
});

export const portfolioPageSchema = z.object({
  itens: z.array(portfolioClientSchema),
  total: z.int().min(0),
  pagina: z.int().min(1),
  tamanhoPagina: z.int().min(1),
});

export type PortfolioClient = z.infer<typeof portfolioClientSchema>;
export type PortfolioPage = z.infer<typeof portfolioPageSchema>;

// 3,000 clients at 60 per page, 25 times the DistriLux portfolio. Past it the
// search belongs on the server (ADR-002): refuse instead of firing hundreds
// of requests.
export const MAX_PORTFOLIO_PAGES = 50;

export class PortfolioTooLargeError extends Error {
  constructor(readonly total: number) {
    super(
      `The portfolio has ${String(total)} clients, more than the portal searches in the browser.`,
    );
    this.name = "PortfolioTooLargeError";
  }
}

// The pages did not add up to the total the API reported, twice in a row: the
// portfolio kept changing during the load (an ERP synchronization).
export class PortfolioChangedError extends Error {
  constructor() {
    super("The client portfolio changed while it was being loaded.");
    this.name = "PortfolioChangedError";
  }
}

function getPage(client: ApiClient, pagina: number): Promise<PortfolioPage> {
  return client.request("clientes", {
    schema: portfolioPageSchema,
    params: { pagina },
  });
}

// One pass over every page. `null` when the pages do not add up to the total:
// a client was removed or added between two requests, so another one may
// have shifted out of every page.
async function loadOnce(client: ApiClient): Promise<PortfolioClient[] | null> {
  const first = await getPage(client, 1);
  const pageCount = Math.ceil(first.total / first.tamanhoPagina);
  if (pageCount > MAX_PORTFOLIO_PAGES) {
    throw new PortfolioTooLargeError(first.total);
  }
  const rest = await Promise.all(
    Array.from({ length: Math.max(0, pageCount - 1) }, (_, index) =>
      getPage(client, index + 2),
    ),
  );
  const pages = [first, ...rest];

  // A client moved to the next page between two requests comes twice.
  const byId = new Map<string, PortfolioClient>();
  for (const customer of pages.flatMap((page) => page.itens)) {
    if (!byId.has(customer.id)) {
      byId.set(customer.id, customer);
    }
  }

  const sameTotal = pages.every((page) => page.total === first.total);
  return sameTotal && byId.size === first.total ? [...byId.values()] : null;
}

// Every client of the signed-in user's portfolio: the server decides which
// ones (RN-08); the portal searches and pages them itself (ADR-002). Any
// failed page fails the whole load, and a load whose pages do not add up is
// done again once, because a partial portfolio would read as "client not
// found".
export async function getClientPortfolio(
  client: ApiClient,
): Promise<PortfolioClient[]> {
  const customers = (await loadOnce(client)) ?? (await loadOnce(client));
  if (customers === null) {
    throw new PortfolioChangedError();
  }
  return customers;
}

// The whole portfolio, loaded once: the term and the page are not in the key,
// so typing and paging never ask the API again (design D2 of the client list).
export function clientPortfolioQueryOptions(client: ApiClient) {
  return queryOptions({
    queryKey: ["customers", "portfolio"] as const,
    queryFn: () => getClientPortfolio(client),
  });
}
