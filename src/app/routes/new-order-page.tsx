import { useNavigate, useSearchParams } from "react-router-dom";

import { useAuthApiClient } from "@/features/auth/components/auth-api-client-context";
import { OrderDraftOpener } from "@/features/orders/components/order-draft-opener";

// /pedidos/novo?cliente=<id>: opens the user's draft for the client and
// replaces the address with the order screen, so going back or reloading
// never opens another draft.
export function NewOrderPage() {
  const client = useAuthApiClient();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const clienteId = params.get("cliente");

  return (
    <OrderDraftOpener
      client={client}
      clienteId={clienteId === null || clienteId === "" ? null : clienteId}
      onOpened={(orderId) => {
        void navigate(`/pedidos/${orderId}/editar`, { replace: true });
      }}
    />
  );
}
