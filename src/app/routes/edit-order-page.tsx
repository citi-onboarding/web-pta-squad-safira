import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { z } from "zod";

import { useAuthApiClient } from "@/features/auth/components/auth-api-client-context";
import { useSession } from "@/features/auth/queries/session-query";
import { OrderEditor } from "@/features/orders/components/order-editor";
import { Banner } from "@/shared/components/ui/banner";

// History state is outside the portal's control, so it is read like any
// external data: only a text notice is shown.
const noticeStateSchema = z.object({ aviso: z.string().min(1) });

// /pedidos/:id/editar: the order assembly screen. Only VENDEDOR and GERENTE
// reach it (role-access.ts). The triage opens it with a notice, shown once:
// the notice leaves the history, so reloading or coming back shows none.
export function EditOrderPage() {
  const { id = "" } = useParams();
  const client = useAuthApiClient();
  const coverages = useSession().data?.substituicoesEmVigor;
  const location = useLocation();
  const navigate = useNavigate();
  const [notice] = useState(() => {
    const parsed = noticeStateSchema.safeParse(location.state);
    return parsed.success ? parsed.data.aviso : null;
  });
  const hasState = location.state !== null;

  useEffect(() => {
    if (hasState) {
      void navigate(location.pathname, { replace: true, state: null });
    }
  }, [hasState, location.pathname, navigate]);

  return (
    <div className="flex flex-col gap-4">
      {notice ? <Banner tone="info">{notice}</Banner> : null}
      <OrderEditor client={client} orderId={id} coverages={coverages} />
    </div>
  );
}
