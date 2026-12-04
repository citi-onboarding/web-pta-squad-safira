import type { ReactNode } from "react";

import type { ApiClient } from "@/shared/lib/api/create-client";

type CustomerOrdersProps = {
  client: ApiClient;
  customerId: string;
  // The profile's last order date (BACK-10), a day sent at midnight UTC.
  ultimoPedidoEm: string | null;
};

export function CustomerOrders(props: CustomerOrdersProps): ReactNode {
  void props;
  throw new Error("Not implemented");
}
