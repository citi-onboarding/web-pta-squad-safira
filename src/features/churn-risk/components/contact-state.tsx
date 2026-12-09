import { Button } from "@/shared/components/ui/button";
import { RiskChip } from "@/shared/components/ui/risk-chip";
import { apiTimestamp } from "@/shared/lib/datetime";
import { FIGURE } from "@/shared/lib/figure";
import { formatDate } from "@/shared/lib/format-date";
import { formatDay } from "@/shared/lib/format-date-time";

import { contactFocusProps } from "../lib/contact-focus";
import { hasCurrentContact } from "../lib/current-contact";
import type { ChurnRiskListItem } from "../types/churn-risk";
import {
  NO_DEADLINE,
  RECORD_CONTACT,
  contactUntil,
  earlierContact,
  recordContactWith,
  recordedContact,
} from "../types/churn-risk-messages";

// "Registrar contato" for one client, in the list, the profile and the
// salesperson's block.
export function RecordContactButton({
  item,
  onRecordContact,
}: {
  item: ChurnRiskListItem;
  onRecordContact: (item: ChurnRiskListItem) => void;
}) {
  return (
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
  );
}

// The contact column of the list, also shown in the client profile.
export function ContactState({
  item,
  onRecordContact,
}: {
  item: ChurnRiskListItem;
  onRecordContact?: (item: ChurnRiskListItem) => void;
}) {
  const contact = item.contato;
  const day = contact ? formatDay(apiTimestamp(contact.em)) : "";

  if (contact && hasCurrentContact(item)) {
    return (
      <p {...contactFocusProps(item.riscoId)} className="outline-none">
        {recordedContact(
          day,
          contact.porNome,
          contact.resultado,
          contact.proximaAcao,
        )}
      </p>
    );
  }

  return (
    <div className="flex flex-col items-start gap-1">
      {item.faixa === "ALTO" && item.prazoContato ? (
        item.contatoAtrasado ? (
          <RiskChip value="CONTATO_ATRASADO" />
        ) : (
          <span className={FIGURE}>
            {contactUntil(formatDate(item.prazoContato))}
          </span>
        )
      ) : (
        <span>{NO_DEADLINE}</span>
      )}
      {contact ? (
        <span className="text-caption text-muted">
          {earlierContact(day, contact.porNome)}
        </span>
      ) : null}
      {onRecordContact ? (
        <RecordContactButton item={item} onRecordContact={onRecordContact} />
      ) : null}
    </div>
  );
}
