import type { ApiClient } from "@/shared/lib/api/create-client";

import { customerPageSchema } from "../types/customer";
import type { CustomerListItem, CustomerPage } from "../types/customer";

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

function getPage(client: ApiClient, pagina: number): Promise<CustomerPage> {
  return client.request("clientes", {
    schema: customerPageSchema,
    params: { pagina },
  });
}

// Every client of the signed-in user's portfolio: the server decides which
// ones (RN-08); the portal searches and pages them itself (ADR-002). Any
// failed page fails the whole load, because a partial portfolio would read
// as "client not found".
export async function getCustomerPortfolio(
  client: ApiClient,
): Promise<CustomerListItem[]> {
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

  // A synchronization between two requests can move a client to another
  // page, so the same client may come twice.
  const byId = new Map<string, CustomerListItem>();
  for (const customer of [first, ...rest].flatMap((page) => page.itens)) {
    if (!byId.has(customer.id)) {
      byId.set(customer.id, customer);
    }
  }
  return [...byId.values()];
}
