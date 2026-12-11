import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";

import { DataTable } from "@/shared/components/ui/data-table";
import type { DataTableColumn } from "@/shared/components/ui/data-table";
import { EmptyState } from "@/shared/components/ui/empty-state";
import { Pagination } from "@/shared/components/ui/pagination";
import { PortfolioLabel } from "@/shared/components/ui/portfolio-label";
import { StatusChip } from "@/shared/components/ui/status-chip";
import { formatCnpj } from "@/shared/lib/format-cnpj";
import { formatMoney } from "@/shared/lib/format-money";
import type { Paged } from "@/shared/lib/paginate";
import type { ActiveSubstitution } from "@/shared/lib/portfolio-coverage";

import type { CustomerListItem } from "../types/customer";

type CustomerListProps = {
  // The page of the clients that match the search.
  results: Paged<CustomerListItem>;
  // "own": a salesperson, who only sees their portfolio (RN-08).
  portfolio: "own" | "all";
  // The portfolios the salesperson covers today (S3T18).
  coverages?: readonly ActiveSubstitution[];
  busca: string;
  hrefForPage: (page: number) => string;
};

// About one or two laptop screens of rows (chosen by the developer on
// 02/12/2026; the prototype's 60 left the pages far below the table).
export const CUSTOMERS_PER_PAGE = 25;

// Codes, CNPJs and money never break in the middle and use tabular figures
// (DESIGN.md, "Typography"); the company name takes the line breaks instead.
const FIGURE = "whitespace-nowrap tabular-nums";

// The profile receives the search and the page, so "← Clientes" returns to them.
function nameColumn(
  busca: string,
  pagina: number,
  coverages: readonly ActiveSubstitution[],
): DataTableColumn<CustomerListItem> {
  return {
    key: "razaoSocial",
    header: "Razão social",
    cell: (customer) => (
      <span className="flex flex-col items-start gap-1">
        <Link
          to={`/clientes/${customer.id}`}
          state={{ busca, pagina }}
          className="font-semibold text-primary underline-offset-4 hover:underline"
        >
          {customer.razaoSocial}
        </Link>
        <PortfolioLabel
          coverages={coverages}
          codigoVendedor={customer.codigoVendedor}
        />
      </span>
    ),
  };
}

const salespersonColumn: DataTableColumn<CustomerListItem> = {
  key: "vendedor",
  header: "Vendedor",
  cell: (customer) => customer.vendedorNome ?? customer.codigoVendedor,
};

function columnsFor(
  portfolio: "own" | "all",
  busca: string,
  pagina: number,
  coverages: readonly ActiveSubstitution[],
) {
  const columns: DataTableColumn<CustomerListItem>[] = [
    {
      key: "codigoErp",
      header: "Código",
      cell: (c) => <span className={FIGURE}>{c.codigoErp}</span>,
    },
    nameColumn(busca, pagina, coverages),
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

export function CustomerList({
  results,
  portfolio,
  coverages = [],
  busca,
  hrefForPage,
}: CustomerListProps) {
  const owned =
    coverages.length > 0
      ? "a sua carteira e as que você está cobrindo"
      : "só a sua carteira";
  const scope =
    portfolio === "own"
      ? `Mostrando ${owned} (${String(results.total)} ${results.total === 1 ? "cliente" : "clientes"}).`
      : "Clientes de todas as carteiras.";

  // After a page change the focus goes to the scope text at the top of the
  // new page, which also tells screen readers the page, so they start there.
  // A new term also goes back to the first page, but then the focus stays in
  // the search field.
  const top = useRef<HTMLParagraphElement>(null);
  const shown = useRef({ page: results.page, busca });
  useEffect(() => {
    if (shown.current.busca === busca && shown.current.page !== results.page) {
      top.current?.focus();
    }
    shown.current = { page: results.page, busca };
  }, [results.page, busca]);

  return (
    <div className="flex flex-col gap-4">
      <p ref={top} tabIndex={-1} className="text-body text-muted">
        {scope}
        {results.pageCount > 1 ? (
          <span className="sr-only">{` Página ${String(results.page)} de ${String(results.pageCount)}.`}</span>
        ) : null}
      </p>
      {results.total === 0 ? (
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
            columns={columnsFor(portfolio, busca, results.page, coverages)}
            rows={results.items}
            getRowKey={(customer) => customer.id}
          />
          <Pagination
            page={results.page}
            pageCount={results.pageCount}
            hrefFor={hrefForPage}
          />
        </>
      )}
    </div>
  );
}
