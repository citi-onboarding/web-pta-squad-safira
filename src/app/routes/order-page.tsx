import { useLocation, useParams } from "react-router-dom";

import { useAuthApiClient } from "@/features/auth/components/auth-api-client-context";
import { OrderDetail } from "@/features/orders/components/order-detail";

// The notice the order screen brings after a send, if any.
function noticeFrom(state: unknown): string | undefined {
  if (
    typeof state === "object" &&
    state !== null &&
    "notice" in state &&
    typeof state.notice === "string"
  ) {
    return state.notice;
  }
  return undefined;
}

// /pedidos/:id: the order page. Only VENDEDOR and GERENTE reach it
// (role-access.ts); FRONT-06 completes it.
export function OrderPage() {
  const { id = "" } = useParams();
  const client = useAuthApiClient();
  const location = useLocation();

  return (
    <OrderDetail
      key={id}
      client={client}
      orderId={id}
      notice={noticeFrom(location.state)}
    />
  );
}
