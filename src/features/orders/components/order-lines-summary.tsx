import { useId } from "react";

import { DataTable } from "@/shared/components/ui/data-table";
import type { DataTableColumn } from "@/shared/components/ui/data-table";
import { formatMoney } from "@/shared/lib/format-money";

import { ITEMS, NO_ORDER_ITEMS, TOTAL } from "../types/order-messages";
import type { Order, OrderItem } from "../types/orders";

const FIGURE = "whitespace-nowrap tabular-nums";

const columns: readonly DataTableColumn<OrderItem>[] = [
  {
    key: "codigo",
    header: "Código",
    cell: (item) => <span className={FIGURE}>{item.codigoErp}</span>,
  },
  { key: "produto", header: "Produto", cell: (item) => item.descricao },
  {
    key: "quantidade",
    header: "Qtd",
    align: "end",
    cell: (item) => (
      <span className={FIGURE}>
        {`${String(item.quantidade)} ${item.unidade}`}
      </span>
    ),
  },
  {
    key: "preco",
    header: "Preço",
    align: "end",
    cell: (item) => (
      <span className={FIGURE}>{formatMoney(item.precoUnitarioCentavos)}</span>
    ),
  },
  {
    key: "subtotal",
    header: "Subtotal",
    align: "end",
    cell: (item) => (
      <span className={FIGURE}>{formatMoney(item.subtotalCentavos)}</span>
    ),
  },
];

// "Itens" of the order page: the lines as the API returns them and the order
// total, read-only (the editor has its own table).
export function OrderLinesSummary({ order }: { order: Order }) {
  const titleId = useId();

  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-3">
      <h2 id={titleId} className="text-title-3 font-semibold">
        {ITEMS}
      </h2>
      {order.itens.length === 0 ? (
        <p className="text-body text-muted">{NO_ORDER_ITEMS}</p>
      ) : (
        <DataTable
          caption={ITEMS}
          columns={columns}
          rows={order.itens}
          getRowKey={(item) => item.produtoId}
        />
      )}
      <dl
        data-testid="order-total"
        className="flex items-baseline justify-between gap-4 border-t border-muted pt-3"
      >
        <dt className="text-body font-semibold">{TOTAL}</dt>
        <dd className={`${FIGURE} text-title-3 font-bold`}>
          {formatMoney(order.totalCentavos)}
        </dd>
      </dl>
    </section>
  );
}
