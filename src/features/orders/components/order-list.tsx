import type { ReactNode } from "react";

import type { OrderListPage } from "../types/orders";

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
};

export const ORDERS_PER_PAGE = 25;

export function OrderList(props: OrderListProps): ReactNode {
  void props;
  throw new Error("Not implemented");
}
