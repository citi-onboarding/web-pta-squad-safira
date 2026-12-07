import { Button } from "@/shared/components/ui/button";
import { RiskChip } from "@/shared/components/ui/risk-chip";
import { apiTimestamp } from "@/shared/lib/datetime";
import { formatDate } from "@/shared/lib/format-date";
import { formatDateTime } from "@/shared/lib/format-date-time";

import { hasCurrentContact } from "../lib/current-contact";
import type { ChurnRiskListItem } from "../types/churn-risk";
import {
  NO_DEADLINE,
  RECORD_CONTACT,
  deadline,
  earlierContact,
  recordContactWith,
  recordedContact,
} from "../types/churn-risk-messages";

// Numbers and dates never break in the middle (DESIGN.md).
const FIGURE = "whitespace-nowrap tabular-nums";

// The contact column of the list, also shown in the client profile.
export function ContactState({
  item,
  onRecordContact,
}: {
  item: ChurnRiskListItem;
  onRecordContact?: (item: ChurnRiskListItem) => void;
}) {
  const contact = item.contato;
  const when = contact ? formatDateTime(apiTimestamp(contact.em)) : "";

  if (contact && hasCurrentContact(item)) {
    return <span>{recordedContact(when, contact.porNome)}</span>;
  }

  return (
    <div className="flex flex-col items-start gap-1">
      {item.faixa === "ALTO" && item.prazoContato ? (
        <>
          {item.contatoAtrasado ? <RiskChip value="CONTATO_ATRASADO" /> : null}
          <span className={FIGURE}>
            {deadline(formatDate(item.prazoContato))}
          </span>
        </>
      ) : (
        <span>{NO_DEADLINE}</span>
      )}
      {contact ? (
        <span className="text-caption text-muted">
          {earlierContact(when, contact.porNome)}
        </span>
      ) : null}
      {onRecordContact ? (
        <Button
          variant="secondary"
          aria-label={recordContactWith(item.cliente.razaoSocial)}
          onClick={() => {
            onRecordContact(item);
          }}
          className="mt-1 h-10 px-3"
        >
          {RECORD_CONTACT}
        </Button>
      ) : null}
    </div>
  );
}
