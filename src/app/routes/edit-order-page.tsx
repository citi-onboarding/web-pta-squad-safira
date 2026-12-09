import { useLocation, useParams } from "react-router-dom";
import { z } from "zod";

import { useAuthApiClient } from "@/features/auth/components/auth-api-client-context";
import { OrderEditor } from "@/features/orders/components/order-editor";
import { Banner } from "@/shared/components/ui/banner";

// History state is outside the portal's control, so it is read like any
// external data: only a text notice is shown.
const noticeStateSchema = z.object({ aviso: z.string().min(1) });

// /pedidos/:id/editar: the order assembly screen. Only VENDEDOR and GERENTE
// reach it (role-access.ts). The triage opens it with a notice.
export function EditOrderPage() {
  const { id = "" } = useParams();
  const client = useAuthApiClient();
  const location = useLocation();
  const notice = noticeStateSchema.safeParse(location.state);

  return (
    <div className="flex flex-col gap-4">
      {notice.success ? <Banner tone="info">{notice.data.aviso}</Banner> : null}
      <OrderEditor client={client} orderId={id} />
    </div>
  );
}
