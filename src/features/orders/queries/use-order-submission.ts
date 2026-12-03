import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { getOrder } from "../api/get-order";
import { submitOrder } from "../api/submit-order";
import type { SubmitOrderBody } from "../api/submit-order";
import { isEditable } from "../types/order-lines";
import { sentNotice } from "../types/order-messages";
import type { Order } from "../types/orders";
import { SENDING_TOO_LONG_MS, sendingSince } from "../types/submission";
import type { SubmissionOutcome } from "../types/submission";
import { orderQueryOptions } from "./orders-query";

type UseOrderSubmissionOptions = {
  client: ApiClient;
  order: Order;
  // The order reached the ERP; the notice says so.
  onSent: (notice: string) => void;
};

// Sends the order and keeps the outcome. Every refusal and every failure
// reads the order again, so the status on screen is always the server's.
export function useOrderSubmission({
  client,
  order,
  onSent,
}: UseOrderSubmissionOptions) {
  const queryClient = useQueryClient();
  const [outcome, setOutcome] = useState<SubmissionOutcome | null>(null);
  const { mutateAsync, isPending } = useMutation({
    mutationFn: (body: SubmitOrderBody) => submitOrder(client, order.id, body),
  });
  const options = orderQueryOptions(client, order.id);
  // One submission at a time, even before the button is disabled.
  const running = useRef(false);

  // The order as the server has it now; undefined when it cannot be read.
  // A failed read must not turn the screen into the load error and hide the
  // outcome, so it goes around the query and only a success updates it.
  async function readAgain(): Promise<Order | null | undefined> {
    try {
      const current = await getOrder(client, order.id);
      queryClient.setQueryData(options.queryKey, current);
      return current;
    } catch {
      return undefined;
    }
  }

  async function submit(body: SubmitOrderBody = {}) {
    if (running.current) {
      return;
    }
    running.current = true;
    try {
      await send(body);
    } finally {
      running.current = false;
    }
  }

  async function send(body: SubmitOrderBody) {
    let result;
    try {
      result = await mutateAsync(body);
    } catch {
      // No answer, or no submission code: the order may already be in the
      // ERP, so the order itself decides what the screen shows.
      const current = await readAgain();
      if (current?.status === "ENVIADO_AO_ERP") {
        setOutcome(null);
        onSent(sentNotice(current.numeroErp));
        return;
      }
      if (current === undefined) {
        // Nothing tells whether the order reached the ERP: say so.
        setOutcome({ kind: "unconfirmed" });
        return;
      }
      setOutcome(
        current !== null && isEditable(current.status)
          ? { kind: "failed" }
          : null,
      );
      return;
    }

    // A new send, and a repeated send of an order already sent, answer 200.
    if (result.kind === "sent") {
      queryClient.setQueryData(options.queryKey, result.order);
      setOutcome(null);
      onSent(sentNotice(result.order.numeroErp));
      return;
    }
    setOutcome({ kind: "refused", problem: result.problem });
    await readAgain();
  }

  // "Voltar ao pedido" in the price dialog: nothing is sent.
  function dismiss() {
    setOutcome(null);
    void readAgain();
  }

  // The refusal the price dialog shows; null when there is none.
  const pricesChanged =
    outcome?.kind === "refused" && outcome.problem.codigo === "PRECOS_MUDARAM"
      ? outcome.problem
      : null;

  return { submit, sending: isPending, outcome, pricesChanged, dismiss };
}

// Calls `onSent` when an order the screen saw in ENVIANDO reaches the ERP.
export function useSendFinished(
  order: Order | null | undefined,
  onSent: (notice: string) => void,
) {
  const previous = useRef(order?.status);

  useEffect(() => {
    if (previous.current === "ENVIANDO" && order?.status === "ENVIADO_AO_ERP") {
      onSent(sentNotice(order.numeroErp));
    }
    previous.current = order?.status;
  }, [order, onSent]);
}

// Whether the order has been in ENVIANDO for more than 3 minutes, checked
// again at the pace the order is read.
export function useSendingTooLong(order: Order, checkEveryMs: number) {
  const sending = order.status === "ENVIANDO";
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!sending) {
      return;
    }
    const timer = setInterval(() => {
      setNow(Date.now());
    }, checkEveryMs);
    return () => {
      clearInterval(timer);
    };
  }, [sending, checkEveryMs]);

  return sending && now - sendingSince(order) > SENDING_TOO_LONG_MS;
}
