import { Link, useLocation } from "react-router-dom";

import { Button } from "@/shared/components/ui/button";
import { DataTable } from "@/shared/components/ui/data-table";
import type { DataTableColumn } from "@/shared/components/ui/data-table";
import { RiskChip } from "@/shared/components/ui/risk-chip";
import { apiTimestamp } from "@/shared/lib/datetime";
import { formatDate } from "@/shared/lib/format-date";
import { formatDateTime } from "@/shared/lib/format-date-time";
import { formatMoney } from "@/shared/lib/format-money";

import {
  CHURN_RISK_CAPTION,
  NO_DEADLINE,
  NO_PURCHASE,
  RECORD_CONTACT,
  deadline,
  earlierContact,
  recordContactWith,
  recordedContact,
} from "../types/churn-risk-messages";
import { hasCurrentContact } from "../lib/current-contact";
import type { ChurnRiskListItem } from "../types/churn-risk";

type ChurnRiskListProps = {
  items: readonly ChurnRiskListItem[];
  // The "Vendedor" column, for the sales manager and finance.
  showSeller: boolean;
  // "Marcar contato", for the sales manager only.
  onRecordContact?: (item: ChurnRiskListItem) => void;
};

// Numbers, dates and money never break in the middle (DESIGN.md).
const FIGURE = "whitespace-nowrap tabular-nums";

function ContactState({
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

export function ChurnRiskList({
  items,
  showSeller,
  onRecordContact,
}: ChurnRiskListProps) {
  // The profile goes back to this list, filters included, and keeps
  // "Clientes em risco" marked in the menu.
  const location = useLocation();
  const from = `${location.pathname}${location.search}`;
  const columns: DataTableColumn<ChurnRiskListItem>[] = [
    {
      key: "cliente",
      header: "Cliente",
      cell: (item) => (
        <span className="flex flex-col">
          <Link
            to={`/clientes/${item.cliente.id}`}
            state={{ from }}
            className="font-semibold text-primary underline-offset-4 hover:underline"
          >
            {item.cliente.razaoSocial}
          </Link>
          <span className={`text-caption text-muted ${FIGURE}`}>
            {item.cliente.codigoErp}
          </span>
        </span>
      ),
    },
    ...(showSeller
      ? [
          {
            key: "vendedor",
            header: "Vendedor",
            cell: (item: ChurnRiskListItem) =>
              item.vendedorNome ?? item.codigoVendedor,
          },
        ]
      : []),
    {
      key: "faixa",
      header: "Risco",
      cell: (item) => <RiskChip value={item.faixa} />,
    },
    {
      key: "motivo",
      header: "Motivo principal",
      cell: (item) => item.motivoPrincipal,
    },
    {
      key: "ultimaCompra",
      header: "Última compra",
      cell: (item) => (
        <span className={FIGURE}>
          {item.ultimaCompraEm ? formatDate(item.ultimaCompraEm) : NO_PURCHASE}
        </span>
      ),
    },
    {
      key: "faturamento",
      header: "Faturamento 12 meses",
      align: "end",
      cell: (item) => (
        <span className={FIGURE}>
          {formatMoney(item.faturamento12MesesCentavos)}
        </span>
      ),
    },
    {
      key: "contato",
      header: "Contato",
      mobileDividerBefore: true,
      cell: (item) => (
        <ContactState
          item={item}
          onRecordContact={
            onRecordContact && !hasCurrentContact(item)
              ? onRecordContact
              : undefined
          }
        />
      ),
    },
  ];

  return (
    <DataTable
      caption={CHURN_RISK_CAPTION}
      columns={columns}
      rows={items}
      getRowKey={(item) => item.riscoId}
    />
  );
}
