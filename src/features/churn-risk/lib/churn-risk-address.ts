import type { ChurnRiskListFilters } from "../types/churn-risk";

export const CHURN_RISK_PATH = "/clientes-em-risco";

// The filters kept in the page address. The salesperson filter is read only
// for the roles that see every portfolio: the contract answers 403 when a
// salesperson sends it.
export function parseChurnRiskAddress(
  query: URLSearchParams,
  allPortfolios: boolean,
): ChurnRiskListFilters {
  const filters: ChurnRiskListFilters = {};
  const vendedor = query.get("vendedor")?.trim();
  const segmento = query.get("segmento")?.trim();

  if (allPortfolios && vendedor) {
    filters.vendedor = vendedor;
  }
  if (segmento) {
    filters.segmento = segmento;
  }
  return filters;
}

export function churnRiskAddress(filters: ChurnRiskListFilters): string {
  const query = new URLSearchParams();

  if (filters.vendedor) {
    query.set("vendedor", filters.vendedor);
  }
  if (filters.segmento) {
    query.set("segmento", filters.segmento);
  }
  const search = query.toString();
  return search ? `${CHURN_RISK_PATH}?${search}` : CHURN_RISK_PATH;
}
