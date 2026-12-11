import { Button } from "@/shared/components/ui/button";
import { RiskChip } from "@/shared/components/ui/risk-chip";
import { apiTimestamp } from "@/shared/lib/datetime";
import { cn } from "@/shared/lib/cn";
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
  sellerRecordedContact,
} from "../types/churn-risk-messages";

type ContactStateProps = {
  item: ChurnRiskListItem;
  // "Registrar contato", shown only while the item has no current contact.
  onRecordContact?: (item: ChurnRiskListItem) => void;
  // "full" in the list and the profile; "compact" in the salesperson's
  // block: the recorded contact without the name, no earlier contact and no
  // "Sem prazo"; "inline" is "compact" laid out on one line.
  variant?: "full" | "compact" | "inline";
};

// The contact of one client: the contact recorded on this calculation, or
// else the deadline of a high risk (or "Contato atrasado"), and the button
// to record it.
export function ContactState({
  item,
  onRecordContact,
  variant = "full",
}: ContactStateProps) {
  const inline = variant === "inline";
  const compact = variant === "compact" || inline;
  const contact = item.contato;
  const day = contact ? formatDay(apiTimestamp(contact.em)) : "";

  if (contact && hasCurrentContact(item)) {
    return (
      <p
        {...contactFocusProps(item.riscoId)}
        className={cn("outline-none", compact && "text-muted")}
      >
        {compact
          ? sellerRecordedContact(day, contact.resultado)
          : recordedContact(
              day,
              contact.porNome,
              contact.resultado,
              contact.proximaAcao,
            )}
      </p>
    );
  }

  let deadline = null;
  if (item.faixa === "ALTO" && item.prazoContato) {
    deadline = item.contatoAtrasado ? (
      <RiskChip value="CONTATO_ATRASADO" />
    ) : (
      <span className={FIGURE}>
        {contactUntil(formatDate(item.prazoContato))}
      </span>
    );
  } else if (!compact) {
    deadline = <span>{NO_DEADLINE}</span>;
  }

  return (
    <div
      className={cn(
        "flex items-start gap-1",
        inline ? "flex-row items-center gap-2 whitespace-nowrap" : "flex-col",
      )}
    >
      {deadline}
      {contact && !compact ? (
        <span className="text-caption text-muted">
          {earlierContact(day, contact.porNome)}
        </span>
      ) : null}
      {onRecordContact ? (
        <Button
          variant="secondary"
          aria-label={recordContactWith(item.cliente.razaoSocial)}
          onClick={() => {
            onRecordContact(item);
          }}
          className={inline ? "h-9 px-3" : "mt-1 h-10 px-3"}
        >
          {RECORD_CONTACT}
        </Button>
      ) : null}
    </div>
  );
}
