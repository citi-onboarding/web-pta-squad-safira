import { CHURN_RISK_PATH } from "@/shared/lib/app-paths";
import { parsePage } from "@/shared/lib/paginate";

import type { ChurnRiskListFilters } from "../types/churn-risk";

// What the page address keeps: the filters the API applies, the filter
// "Só com contato atrasado" and the page, both applied in the browser.
export type ChurnRiskAddress = {
  filters: ChurnRiskListFilters;
  lateOnly: boolean;
  page: number;
};

// The salesperson filter is read only for the roles that see every
// portfolio: the contract answers 403 when a salesperson sends it.
export function parseChurnRiskAddress(
  query: URLSearchParams,
  allPortfolios: boolean,
): ChurnRiskAddress {
  const filters: ChurnRiskListFilters = {};
  const vendedor = query.get("vendedor")?.trim();
  const segmento = query.get("segmento")?.trim();

  if (allPortfolios && vendedor) {
    filters.vendedor = vendedor;
  }
  if (segmento) {
    filters.segmento = segmento;
  }
  return {
    filters,
    lateOnly: query.get("atrasado") === "1",
    page: parsePage(query.get("pagina")),
  };
}

// Page 1 has no `pagina`, and the late filter off has no `atrasado`.
export function churnRiskAddress({
  filters,
  lateOnly,
  page,
}: ChurnRiskAddress): string {
  const query = new URLSearchParams();

  if (filters.vendedor) {
    query.set("vendedor", filters.vendedor);
  }
  if (filters.segmento) {
    query.set("segmento", filters.segmento);
  }
  if (lateOnly) {
    query.set("atrasado", "1");
  }
  if (page > 1) {
    query.set("pagina", String(page));
  }
  const search = query.toString();
  return search ? `${CHURN_RISK_PATH}?${search}` : CHURN_RISK_PATH;
}
