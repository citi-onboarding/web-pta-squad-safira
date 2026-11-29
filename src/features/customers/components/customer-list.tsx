import { Link } from "react-router-dom";

import { DataTable } from "@/shared/components/ui/data-table";
import type { DataTableColumn } from "@/shared/components/ui/data-table";
import { EmptyState } from "@/shared/components/ui/empty-state";
import { StatusChip } from "@/shared/components/ui/status-chip";
import { formatCnpj } from "@/shared/lib/format-cnpj";
import { formatMoney } from "@/shared/lib/format-money";

import type { CustomerListItem, CustomerPage } from "../types/customer";

type CustomerListProps = {
  page: CustomerPage;
  // "own": a salesperson, who only sees their portfolio (RN-08).
  portfolio: "own" | "all";
  busca: string;
};

// Codes, CNPJs and money never break in the middle and use tabular figures
// (DESIGN.md, "Typography"); the company name takes the line breaks instead.
const FIGURE = "whitespace-nowrap tabular-nums";

// The profile receives the search, so "← Clientes" returns to it.
function nameColumn(busca: string): DataTableColumn<CustomerListItem> {
  return {
    key: "razaoSocial",
    header: "Razão social",
    cell: (customer) => (
      <Link
        to={`/clientes/${customer.id}`}
        state={{ busca }}
        className="font-semibold text-primary underline-offset-4 hover:underline"
      >
        {customer.razaoSocial}
      </Link>
    ),
  };
}

const salespersonColumn: DataTableColumn<CustomerListItem> = {
  key: "vendedor",
  header: "Vendedor",
  cell: (customer) => customer.vendedorNome ?? customer.codigoVendedor,
};

function columnsFor(portfolio: "own" | "all", busca: string) {
  const columns: DataTableColumn<CustomerListItem>[] = [
    {
      key: "codigoErp",
      header: "Código",
      cell: (c) => <span className={FIGURE}>{c.codigoErp}</span>,
    },
    nameColumn(busca),
    {
      key: "cnpj",
      header: "CNPJ",
      cell: (c) => <span className={FIGURE}>{formatCnpj(c.cnpj)}</span>,
    },
    {
      key: "cidade",
      header: "Cidade/UF",
      cell: (c) => `${c.cidade}/${c.uf}`,
    },
  ];

  if (portfolio === "all") {
    columns.push(salespersonColumn);
  }

  columns.push(
    {
      key: "status",
      header: "Status",
      cell: (c) => <StatusChip status={c.status} />,
    },
    {
      key: "limiteDisponivel",
      header: "Limite disponível",
      align: "end",
      cell: (c) => (
        <span className={FIGURE}>
          {formatMoney(c.limiteDisponivelCentavos)}
        </span>
      ),
    },
  );

  return columns;
}

export function CustomerList({ page, portfolio, busca }: CustomerListProps) {
  const scope =
    portfolio === "own"
      ? `Mostrando só a sua carteira (${String(page.total)} ${page.total === 1 ? "cliente" : "clientes"}).`
      : "Clientes de todas as carteiras.";

  return (
    <div className="flex flex-col gap-4">
      <p className="text-body text-muted">{scope}</p>
      {page.itens.length === 0 ? (
        <EmptyState
          message={
            busca !== ""
              ? "Nenhum cliente encontrado na sua busca."
              : portfolio === "own"
                ? "Nenhum cliente na sua carteira."
                : "Nenhum cliente cadastrado."
          }
        />
      ) : (
        <>
          <DataTable
            caption="Clientes"
            columns={columnsFor(portfolio, busca)}
            rows={page.itens}
            getRowKey={(customer) => customer.id}
          />
          {page.total > page.itens.length ? (
            <p className="text-body text-muted">
              {`Mostrando ${String(page.itens.length)} de ${String(page.total)}. Refine a busca.`}
            </p>
          ) : null}
        </>
      )}
    </div>
  );
}
