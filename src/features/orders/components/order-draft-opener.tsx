/* eslint-disable @typescript-eslint/no-unused-vars -- Red-phase skeleton, replaced in Green. */
import type { ApiClient } from "@/shared/lib/api/create-client";

type OrderDraftOpenerProps = {
  client: ApiClient;
  clienteId: string | null;
  onOpened: (orderId: string) => void;
};

export function OrderDraftOpener(_props: OrderDraftOpenerProps) {
  return null;
}
