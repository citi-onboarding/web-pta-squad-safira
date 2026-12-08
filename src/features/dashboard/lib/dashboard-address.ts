import { parsePage } from "@/shared/lib/paginate";

import type { DashboardAddress } from "../types/dashboard";

export const DASHBOARD_PATH = "/painel";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function parseDashboardAddress(
  query: URLSearchParams,
): DashboardAddress {
  const data = query.get("data")?.trim();
  const vendedor = query.get("vendedor")?.trim();

  return {
    data: data && ISO_DATE.test(data) ? data : undefined,
    aba: query.get("aba") === "atraso" ? "atraso" : "semana",
    vendedor: vendedor || undefined,
    pagina: parsePage(query.get("pagina")),
  };
}

export function dashboardAddress(address: DashboardAddress): string {
  const query = new URLSearchParams();

  if (address.data) {
    query.set("data", address.data);
  }
  if (address.aba === "atraso") {
    query.set("aba", "atraso");
  }
  if (address.vendedor) {
    query.set("vendedor", address.vendedor);
  }
  if (address.pagina > 1) {
    query.set("pagina", String(address.pagina));
  }
  const search = query.toString();
  return search ? `${DASHBOARD_PATH}?${search}` : DASHBOARD_PATH;
}
