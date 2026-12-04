import { useQuery } from "@tanstack/react-query";
import { useId } from "react";
import { Link } from "react-router-dom";

import { ErrorState } from "@/shared/components/ui/error-state";
import { LoadingState } from "@/shared/components/ui/loading-state";
import { StatusChip } from "@/shared/components/ui/status-chip";
import type { ApiClient } from "@/shared/lib/api/create-client";
import { parseAbsolute } from "@/shared/lib/datetime";
import { formatDate } from "@/shared/lib/format-date";
import { formatDay } from "@/shared/lib/format-date-time";
import { formatMoney } from "@/shared/lib/format-money";

import { customerOrdersQueryOptions } from "../queries/customers-query";
import type { CustomerOrder } from "../types/customer";

// How many orders the profile shows; the rest are in "Meus pedidos".
const SHOWN = 5;

const FIGURE = "whitespace-nowrap tabular-nums";

// A moment of the API as a timestamp. The contract accepts any precision of
// seconds and `parseAbsolute` (AGENTS.md) at most milliseconds, so the
// fraction is cut to three digits first, as the order list does.
function apiTimestamp(text: string): number {
  return parseAbsolute(text.replace(/(\.\d{3})\d+/, "$1"));
}

// `ultimoPedidoEm` is a day, not a moment: BACK-10 (PR #42) sends the latest
// issue date of the client's titles at midnight UTC. Its day is read in UTC;
// in Recife time it would be the day before.
function lastOrderDay(ultimoPedidoEm: string): string {
  const utcDay = new Date(apiTimestamp(ultimoPedidoEm))
    .toISOString()
    .slice(0, 10);
  return formatDate(utcDay);
}

type CustomerOrdersProps = {
  client: ApiClient;
  customerId: string;
  // The profile's last order date (BACK-10), a day sent at midnight UTC.
  ultimoPedidoEm: string | null;
  // Whether "#<numero>" links to the order page: false for finance, which
  // cannot open it yet (FRONT-16). True when left out.
  linkOrders?: boolean;
};

// "Pedidos deste cliente no portal": the client's five most recent orders,
// as the API returns them for the signed-in user (RN-08). A failure here
// does not hide the rest of the profile.
export function CustomerOrders({
  client,
  customerId,
  ultimoPedidoEm,
  linkOrders = true,
}: CustomerOrdersProps) {
  const titleId = useId();
  const orders = useQuery(customerOrdersQueryOptions(client, customerId));

  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id={titleId} className="text-title-3 font-semibold">
          Pedidos deste cliente no portal
        </h2>
        {ultimoPedidoEm === null ? null : (
          <p className="text-caption text-muted tabular-nums">
            {`Último pedido em ${lastOrderDay(ultimoPedidoEm)}`}
          </p>
        )}
      </div>

      {orders.isPending ? (
        <LoadingState label="Carregando pedidos…" className="min-h-16" />
      ) : orders.isError ? (
        <ErrorState
          message="Não foi possível carregar os pedidos. Tente de novo."
          onRetry={() => void orders.refetch()}
          className="py-4"
        />
      ) : orders.data.itens.length === 0 ? (
        <p className="text-body text-muted">Nenhum pedido no portal ainda.</p>
      ) : (
        <>
          <ul className="flex flex-col">
            {orders.data.itens.slice(0, SHOWN).map((order) => (
              <OrderRow key={order.id} order={order} link={linkOrders} />
            ))}
          </ul>
          {orders.data.total > SHOWN ? (
            <p className="text-caption text-muted">
              {`Mostrando os ${String(SHOWN)} mais recentes de ${String(orders.data.total)}.`}
            </p>
          ) : null}
        </>
      )}
    </section>
  );
}

function OrderRow({ order, link }: { order: CustomerOrder; link: boolean }) {
  const number = `#${String(order.numero)}`;

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-muted py-2 last:border-b-0">
      {link ? (
        <Link
          to={`/pedidos/${order.id}`}
          className={`${FIGURE} font-semibold text-primary underline-offset-4 hover:underline`}
        >
          {number}
        </Link>
      ) : (
        <span className={`${FIGURE} font-semibold`}>{number}</span>
      )}
      <span className={`${FIGURE} text-body text-muted`}>
        {formatDay(apiTimestamp(order.criadoEm))}
      </span>
      {/* On the phone the chip takes its own line, so the number, the date,
          and the total stay together on the first one. */}
      <span className="order-last basis-full sm:order-none sm:basis-auto">
        <StatusChip status={order.status} />
      </span>
      <span className={`${FIGURE} ms-auto text-body font-semibold`}>
        {formatMoney(order.totalCentavos)}
      </span>
    </li>
  );
}
