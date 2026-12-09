import { paginate } from "@/shared/lib/paginate";
import type { Paged } from "@/shared/lib/paginate";

import type { ChurnRiskListItem } from "../types/churn-risk";

// Pages of 25, like the other lists; the API sends the whole list.
const CLIENTS_PER_PAGE = 25;

// The clients of one page, after "Só com contato atrasado": both are applied
// in the browser, since the contract accepts only the salesperson and the
// segment. The total counts every client after the filter.
export function visibleClients(
  items: readonly ChurnRiskListItem[],
  lateOnly: boolean,
  page: number,
): Paged<ChurnRiskListItem> {
  return paginate(
    lateOnly ? items.filter((item) => item.contatoAtrasado) : items,
    page,
    CLIENTS_PER_PAGE,
  );
}
