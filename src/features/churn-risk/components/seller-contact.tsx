import { RiskChip } from "@/shared/components/ui/risk-chip";
import { apiTimestamp } from "@/shared/lib/datetime";
import { FIGURE } from "@/shared/lib/figure";
import { formatDate } from "@/shared/lib/format-date";
import { formatDay } from "@/shared/lib/format-date-time";

import { contactFocusProps } from "../lib/contact-focus";
import { hasCurrentContact } from "../lib/current-contact";
import type { ChurnRiskListItem } from "../types/churn-risk";
import {
  contactUntil,
  sellerRecordedContact,
} from "../types/churn-risk-messages";

// The contact of one high-risk client, as the salesperson sees it: the date
// and the result once recorded, otherwise the deadline or "Contato atrasado".
export function SellerContact({ item }: { item: ChurnRiskListItem }) {
  if (item.contato && hasCurrentContact(item)) {
    return (
      <span
        {...contactFocusProps(item.riscoId)}
        className="text-muted outline-none"
      >
        {sellerRecordedContact(
          formatDay(apiTimestamp(item.contato.em)),
          item.contato.resultado,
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
