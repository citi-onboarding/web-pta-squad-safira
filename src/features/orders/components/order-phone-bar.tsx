import { useId } from "react";

import { Button } from "@/shared/components/ui/button";
import { formatMoney } from "@/shared/lib/format-money";

import { SEND_SHORT, SENDING_SHORT } from "../types/order-messages";
import type { Order } from "../types/orders";

type OrderPhoneBarProps = {
  order: Order;
  canSend: boolean;
  onSend: () => void;
  // The order is being sent: the button says so.
  sending?: boolean;
  // A short reason shown in the bar; null when it shows none.
  blockedReason?: string | null;
};

// The prototype's bottom bar on the phone: the total, the available limit
// (not the amount after the order), and "Enviar".
export function OrderPhoneBar({
  order,
  canSend,
  onSend,
  sending = false,
  blockedReason = null,
}: OrderPhoneBarProps) {
  const reasonId = useId();

  return (
    <section
      aria-label="Total e envio"
      className="fixed inset-x-0 bottom-0 z-10 flex items-center gap-3 border-t bg-surface px-4 py-3 md:hidden"
    >
      <p className="grow text-caption tabular-nums">
        <span className="block font-semibold">
          {`Total ${formatMoney(order.totalCentavos)}`}
        </span>
        <span className="block text-muted">
          {`Disponível ${formatMoney(order.credito.limiteDisponivelCentavos)}`}
        </span>
        {blockedReason === null ? null : (
          <span id={reasonId} className="block font-medium">
            {blockedReason}
          </span>
        )}
      </p>
      <Button
        aria-describedby={blockedReason === null ? undefined : reasonId}
        disabled={!canSend}
        loading={sending}
        onClick={onSend}
      >
        {sending ? SENDING_SHORT : SEND_SHORT}
      </Button>
    </section>
  );
}
