import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";

import { DataTable } from "@/shared/components/ui/data-table";
import type { DataTableColumn } from "@/shared/components/ui/data-table";
import { EmptyState } from "@/shared/components/ui/empty-state";
import { Pagination } from "@/shared/components/ui/pagination";
import { PortfolioLabel } from "@/shared/components/ui/portfolio-label";
import { StatusChip } from "@/shared/components/ui/status-chip";
import { apiTimestamp } from "@/shared/lib/datetime";
import { formatDay } from "@/shared/lib/format-date-time";
import { formatMoney } from "@/shared/lib/format-money";
import { lastPage } from "@/shared/lib/paginate";
import type { ActiveSubstitution } from "@/shared/lib/portfolio-coverage";

import {
  NO_ERP_NUMBER,
  NO_ORDER_WITH_FILTERS,
  NO_ORDER_YET,
  ORDERS_CAPTION,
} from "../types/order-messages";
import type { OrderListItem, OrderListPage } from "../types/orders";

type OrderListProps = {
  // The page the API returned.
  page: OrderListPage;
  // Whether a client or status filter is in use, for the empty message.
  filtered: boolean;
  hrefForPage: (page: number) => string;
  // The list address, so the order page can come back to it.
  listAddress: string;
  // The "Vendedor" column, for the sales manager and finance (FRONT-17).
  showSeller?: boolean;
  // The portfolios the salesperson covers today (S3T18).
  coverages?: readonly ActiveSubstitution[];
};

// Numbers, dates and money never break in the middle and use tabular figures
// (DESIGN.md, "Typography"); the company name takes the line breaks instead.
const FIGURE = "whitespace-nowrap tabular-nums";

// The day the order was created, in Recife time.
function orderDate(criadoEm: string): string {
  return formatDay(apiTimestamp(criadoEm));
}

// The order number is the row's link. Its clickable area covers the whole
// row (the row is `relative`), so anywhere in the row opens the order, while
// keyboards and screen readers reach one link per order.
function numberColumn(listAddress: string): DataTableColumn<OrderListItem> {
  return {
    key: "numero",
    header: "Pedido",
    cell: (order) => (
      <Link
        to={`/pedidos/${order.id}`}
        state={{ from: listAddress }}
        className={`${FIGURE} font-semibold text-primary underline-offset-4 after:absolute after:inset-0 after:content-[''] hover:underline`}
      >
        #{order.numero}
      </Link>
    ),
  };
}

function clientColumn(
  coverages: readonly ActiveSubstitution[],
): DataTableColumn<OrderListItem> {
  return {
    key: "cliente",
    header: "Cliente",
    cell: (order) => (
      <span className="flex flex-col items-start gap-1">
        {order.cliente.razaoSocial}
        <PortfolioLabel
          coverages={coverages}
          codigoVendedor={order.vendedor.codigoVendedor}
        />
      </span>
    ),
  };
}

const sellerColumn: DataTableColumn<OrderListItem> = {
  key: "vendedor",
  header: "Vendedor",
  cell: (order) => order.vendedor.nome ?? order.vendedor.codigoVendedor,
};

const restColumns: DataTableColumn<OrderListItem>[] = [
  {
    key: "data",
    header: "Data",
    cell: (order) => (
      <span className={FIGURE}>{orderDate(order.criadoEm)}</span>
    ),
  },
  {
    key: "status",
    header: "Status",
    cell: (order) => <StatusChip status={order.status} />,
  },
  {
    key: "numeroErp",
    header: "Nº ERP",
    cell: (order) => (
      <span className={FIGURE}>{order.numeroErp ?? NO_ERP_NUMBER}</span>
    ),
  },
  {
    key: "total",
    header: "Total",
    align: "end",
    cell: (order) => (
      <span className={FIGURE}>{formatMoney(order.totalCentavos)}</span>
    ),
  },
];

function columnsFor(
  listAddress: string,
  showSeller: boolean,
  coverages: readonly ActiveSubstitution[],
) {
  return [
    numberColumn(listAddress),
    clientColumn(coverages),
    ...(showSeller ? [sellerColumn] : []),
    ...restColumns,
  ];
}

export function OrderList({
  page,
  filtered,
  hrefForPage,
  listAddress,
  showSeller = false,
  coverages = [],
}: OrderListProps) {
  const pageCount = lastPage(page.total, page.tamanhoPagina);

  // After a page change the focus goes to the top of the new page, where
  // screen readers also hear the page number. A new filter goes back to the
  // first page too, but then the focus stays in the filter.
  const top = useRef<HTMLParagraphElement>(null);
  const shown = useRef({ pagina: page.pagina, filtered });
  useEffect(() => {
    if (
      shown.current.filtered === filtered &&
      shown.current.pagina !== page.pagina
    ) {
      top.current?.focus();
    }
    shown.current = { pagina: page.pagina, filtered };
  }, [page.pagina, filtered]);

  if (page.itens.length === 0) {
    return (
      <EmptyState message={filtered ? NO_ORDER_WITH_FILTERS : NO_ORDER_YET} />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {pageCount > 1 ? (
        <p ref={top} tabIndex={-1} className="sr-only">
          {`Página ${String(page.pagina)} de ${String(pageCount)}.`}
        </p>
      ) : null}
      <DataTable
        caption={ORDERS_CAPTION}
        columns={columnsFor(listAddress, showSeller, coverages)}
        rows={page.itens}
        getRowKey={(order) => order.id}
        rowClassName="relative"
      />
      {pageCount > 1 ? (
        <Pagination
          page={page.pagina}
          pageCount={pageCount}
          hrefFor={hrefForPage}
        />
      ) : null}
    </div>
  );
}
