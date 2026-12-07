import { RiskChip } from "@/shared/components/ui/risk-chip";
import { apiTimestamp } from "@/shared/lib/datetime";
import { formatDate } from "@/shared/lib/format-date";
import { formatDateTime } from "@/shared/lib/format-date-time";

import { hasCurrentContact } from "../lib/current-contact";
import type { ChurnRiskListItem } from "../types/churn-risk";
import { contactUntil, recordedContact } from "../types/churn-risk-messages";

// Numbers and dates never break in the middle (DESIGN.md).
const FIGURE = "whitespace-nowrap tabular-nums";

// The contact of one high-risk client, as the salesperson sees it: they do
// not record it (the manager does, US-027).
export function SellerContact({ item }: { item: ChurnRiskListItem }) {
  if (item.contato && hasCurrentContact(item)) {
    return (
      <span className="text-muted">
        {recordedContact(
          formatDateTime(apiTimestamp(item.contato.em)),
          item.contato.porNome,
        )}
      </span>
    );
  }
  if (item.contatoAtrasado) {
    return <RiskChip value="CONTATO_ATRASADO" />;
  }
  if (item.prazoContato) {
    return (
      <span className={FIGURE}>
        {contactUntil(formatDate(item.prazoContato))}
      </span>
    );
  }
  return null;
}
