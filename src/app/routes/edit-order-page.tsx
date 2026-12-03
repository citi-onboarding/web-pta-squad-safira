import { useParams } from "react-router-dom";

import { useAuthApiClient } from "@/features/auth/components/auth-api-client-context";
import { useSession } from "@/features/auth/queries/session-query";
import { OrderEditor } from "@/features/orders/components/order-editor";

// /pedidos/:id/editar: the order assembly screen. Only VENDEDOR and GERENTE
// reach it (role-access.ts).
export function EditOrderPage() {
  const { id = "" } = useParams();
  const client = useAuthApiClient();
  const session = useSession();

  return (
    <OrderEditor
      client={client}
      orderId={id}
      role={session.data?.papel === "GERENTE" ? "GERENTE" : "VENDEDOR"}
      // FRONT-05 implements the submission flow behind this hand-off.
      onSend={() => undefined}
    />
  );
}
