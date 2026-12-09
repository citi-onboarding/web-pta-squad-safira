import { Link, useLocation } from "react-router-dom";

import { DataTable } from "@/shared/components/ui/data-table";
import type { DataTableColumn } from "@/shared/components/ui/data-table";
import { RiskChip } from "@/shared/components/ui/risk-chip";
import { FIGURE } from "@/shared/lib/figure";
import { formatDate } from "@/shared/lib/format-date";
import { formatMoney } from "@/shared/lib/format-money";
import { originState } from "@/shared/lib/navigation-origin";

import { hasCurrentContact } from "../lib/current-contact";
import { CHURN_RISK_CAPTION, NO_PURCHASE } from "../types/churn-risk-messages";
import type { ChurnRiskListItem } from "../types/churn-risk";
import { ContactState } from "./contact-state";

type ChurnRiskListProps = {
  items: readonly ChurnRiskListItem[];
  // The "Vendedor" column, for the sales manager and finance.
  showSeller: boolean;
  // "Registrar contato", for the sales manager and the salesperson.
  onRecordContact?: (item: ChurnRiskListItem) => void;
};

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
            state={originState(from)}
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
