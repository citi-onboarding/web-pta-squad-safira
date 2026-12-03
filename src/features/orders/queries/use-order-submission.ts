import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { getOrder } from "../api/get-order";
import { submitOrder } from "../api/submit-order";
import type { SubmitOrderBody } from "../api/submit-order";
import { isEditable } from "../types/order-lines";
import { alreadySentNotice, sentNotice } from "../types/order-messages";
import type { Order, SubmissionProblem } from "../types/orders";
import { SENDING_TOO_LONG_MS, sendingSince } from "../types/submission";
import { orderQueryOptions } from "./orders-query";

export type SubmissionOutcome =
  | { kind: "refused"; problem: SubmissionProblem }
  // No submission code and the order can still be edited.
  | { kind: "failed" };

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
  const { queryKey } = orderQueryOptions(client, order.id);

  async function readAgain(): Promise<Order | null | undefined> {
    try {
      return await queryClient.fetchQuery({
        queryKey,
        queryFn: () => getOrder(client, order.id),
        staleTime: 0,
      });
    } catch {
      return undefined;
    }
  }

  async function submit(body: SubmitOrderBody = {}) {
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
      setOutcome(
        current && isEditable(current.status) ? { kind: "failed" } : null,
      );
      return;
    }

    if (result.kind === "sent") {
      queryClient.setQueryData(queryKey, result.order);
      setOutcome(null);
      onSent(sentNotice(result.order.numeroErp));
      return;
    }
    if (result.problem.codigo === "JA_ENVIADO") {
      setOutcome(null);
      onSent(alreadySentNotice(result.problem.numeroErp));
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
