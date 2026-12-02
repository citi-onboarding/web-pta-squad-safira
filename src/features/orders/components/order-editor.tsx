/* eslint-disable @typescript-eslint/no-unused-vars -- Red-phase skeleton, replaced in Green. */
import type { ApiClient } from "@/shared/lib/api/create-client";

import type { Order } from "../types/orders";

export type OrderRole = "VENDEDOR" | "GERENTE";

type OrderEditorProps = {
  client: ApiClient;
  orderId: string;
  role: OrderRole;
  onSend: (order: Order) => void;
  saveDelayMs?: number;
  searchDelayMs?: number;
};

export function OrderEditor(_props: OrderEditorProps) {
  return null;
}
