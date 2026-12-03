import type { ApiClient } from "@/shared/lib/api/create-client";

type OrderDetailProps = {
  client: ApiClient;
  orderId: string;
  // The notice brought from the submission, such as "Pedido enviado ao ERP: nº P-1001".
  notice?: string;
  // Pause between reads of an order in ENVIANDO.
  pollIntervalMs?: number;
};

// Red: not implemented yet.
export function OrderDetail(props: OrderDetailProps) {
  void props;
  return <p>Not implemented</p>;
}
