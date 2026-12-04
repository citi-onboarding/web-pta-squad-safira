import type { ReactNode } from "react";

import type { OrderStatus } from "../types/orders";

type OrderFiltersProps = {
  busca: string;
  status: OrderStatus | null;
  // Called after the person stops typing, with the field's text.
  onBuscaChange: (busca: string) => void;
  onStatusChange: (status: OrderStatus | null) => void;
  // Pause after the last key before searching.
  delayMs?: number;
};

export function OrderFilters(props: OrderFiltersProps): ReactNode {
  void props;
  throw new Error("Not implemented");
}
