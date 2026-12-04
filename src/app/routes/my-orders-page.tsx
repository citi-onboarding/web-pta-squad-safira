import { useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import { useAuthApiClient } from "@/features/auth/components/auth-api-client-context";
import { OrderFilters } from "@/features/orders/components/order-filters";
import { OrderList } from "@/features/orders/components/order-list";
import {
  orderListAddress,
  parseOrderListAddress,
} from "@/features/orders/lib/order-list-address";
import { ordersQueryOptions } from "@/features/orders/queries/orders-query";
import {
  LOADING_ORDERS,
  MY_ORDERS_TEXT,
  MY_ORDERS_TITLE,
  ORDERS_LOAD_FAILED,
} from "@/features/orders/types/order-messages";
import type { OrderStatus } from "@/features/orders/types/orders";
import { ErrorState } from "@/shared/components/ui/error-state";
import { LoadingState } from "@/shared/components/ui/loading-state";

// /pedidos: the salesperson's orders (US-009). The filters and the page live
// in the address, so a reload, a shared link, and coming back from an order
// keep them; the server searches, filters, sorts, and pages (BACK-10).
export function MyOrdersPage() {
  const client = useAuthApiClient();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const query = searchParams.toString();
  const filters = useMemo(
    () => parseOrderListAddress(new URLSearchParams(query)),
    [query],
  );
  const orders = useQuery(ordersQueryOptions(client, filters));
  const listAddress = orderListAddress(filters);

  // A new filter goes back to the first page.
  const handleBusca = useCallback(
    (busca: string) => {
      void navigate(orderListAddress({ ...filters, busca, pagina: 1 }), {
        preventScrollReset: true,
      });
    },
    [navigate, filters],
  );
  const handleStatus = useCallback(
    (status: OrderStatus | null) => {
      void navigate(orderListAddress({ ...filters, status, pagina: 1 }), {
        preventScrollReset: true,
      });
    },
    [navigate, filters],
  );

  // A page after the last answers with no orders and the real total: show
  // the last page instead.
  const data = orders.data;
  const lastPage =
    data === undefined
      ? 1
      : Math.max(1, Math.ceil(data.total / data.tamanhoPagina));
  const pastLastPage =
    data !== undefined &&
    data.itens.length === 0 &&
    data.total > 0 &&
    filters.pagina > lastPage;
  useEffect(() => {
    if (pastLastPage) {
      void navigate(orderListAddress({ ...filters, pagina: lastPage }), {
        replace: true,
      });
    }
  }, [pastLastPage, lastPage, filters, navigate]);

  const filtered = filters.busca.trim() !== "" || filters.status !== null;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-title-2 font-bold">{MY_ORDERS_TITLE}</h1>
        <p className="text-body text-muted">{MY_ORDERS_TEXT}</p>
      </div>
      <OrderFilters
        busca={filters.busca}
        status={filters.status}
        onBuscaChange={handleBusca}
        onStatusChange={handleStatus}
      />
      {orders.isPending || pastLastPage ? (
        <LoadingState label={LOADING_ORDERS} />
      ) : data === undefined ? (
        <ErrorState
          message={ORDERS_LOAD_FAILED}
          onRetry={() => void orders.refetch()}
        />
      ) : (
        <OrderList
          page={data}
          filtered={filtered}
          listAddress={listAddress}
          hrefForPage={(pagina) => orderListAddress({ ...filters, pagina })}
        />
      )}
    </div>
  );
}
