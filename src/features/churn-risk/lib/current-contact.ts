import { parseAbsolute } from "@/shared/lib/datetime";

import type { ChurnRiskListItem } from "../types/churn-risk";

// A contact at or after the item's calculation was recorded on this
// calculation: nobody records on a calculation before it exists. An older
// one belongs to an earlier week and does not close this week's deadline.
export function hasCurrentContact(item: ChurnRiskListItem): boolean {
  return (
    item.contato !== null &&
    parseAbsolute(item.contato.em) >= parseAbsolute(item.calculadoEm)
  );
}
