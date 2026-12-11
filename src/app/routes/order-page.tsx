import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";

import { useAuthApiClient } from "@/features/auth/components/auth-api-client-context";
import { useSession } from "@/features/auth/queries/session-query";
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

// The list the person came from, with its filters and page (order-list.tsx
// sends it), so "← Voltar" returns there. Only an address of the order list.
function fromOf(state: unknown): string | undefined {
  if (
    typeof state === "object" &&
    state !== null &&
    "from" in state &&
    typeof state.from === "string" &&
    /^\/pedidos(\?|$)/.test(state.from)
  ) {
    return state.from;
  }
  return undefined;
}

// /pedidos/:id: finance can view the order without changing or sending it.
export function OrderPage() {
  const { id = "" } = useParams();
  const client = useAuthApiClient();
  const session = useSession().data;
  const readOnly = session?.papel === "FINANCEIRO";
  const location = useLocation();
  const navigate = useNavigate();
  // Kept for this visit only: the address drops it at once, so a reload or
  // the browser history does not show it again. It belongs to the order it
  // came with, and the page stays mounted when the address goes to another.
  const incoming = noticeFrom(location.state);
  const from = fromOf(location.state);
  const [notice, setNotice] = useState(() => ({ id, text: incoming }));
  if (
    incoming !== undefined &&
    (notice.id !== id || notice.text !== incoming)
  ) {
    setNotice({ id, text: incoming });
  }
  const carriesNotice = incoming !== undefined;

  useEffect(() => {
    if (carriesNotice) {
      void navigate(
        {
          pathname: location.pathname,
          search: location.search,
          hash: location.hash,
        },
        // The way back stays, so "← Voltar" still knows the list.
        { replace: true, state: from === undefined ? null : { from } },
      );
    }
  }, [
    carriesNotice,
    from,
    navigate,
    location.pathname,
    location.search,
    location.hash,
  ]);

  return (
    <OrderDetail
      key={id}
      client={client}
      orderId={id}
      notice={notice.id === id ? notice.text : undefined}
      backTo={from}
      readOnly={readOnly}
      coverages={session?.substituicoesEmVigor}
    />
  );
}
