import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { getOrder } from "../api/get-order";
import { submitOrder } from "../api/submit-order";
import type { SubmitOrderBody } from "../api/submit-order";
import { isEditable } from "../types/order-lines";
import { sentNotice } from "../types/order-messages";
import type { Order } from "../types/orders";
import {
  SENDING_TOO_LONG_MS,
  sendingSince,
  unavailableInOrder,
} from "../types/submission";
import type { SubmissionOutcome } from "../types/submission";
import { orderQueryOptions } from "./orders-query";

type UseOrderSubmissionOptions = {
  client: ApiClient;
  order: Order;
  // The order reached the ERP; the notice says so.
  onSent: (notice: string) => void;
};

// The version of the order an outcome was given for: once the order changes,
// by a save, the polling, or another device, the outcome no longer applies.
function versionOf(order: Order | null | undefined): string {
  return order ? `${order.status}|${order.atualizadoEm}` : "";
}

type KeptOutcome = { outcome: SubmissionOutcome; version: string };

// The kept outcome, if it still applies to the order: an outcome holds while
// the order is as it was, but the unavailable products stay while the person
// removes them, which saves the order, until none is among its items.
function stillApplies(kept: KeptOutcome | null, order: Order) {
  if (kept === null) {
    return null;
  }
  const { outcome } = kept;
  if (
    outcome.kind === "refused" &&
    outcome.problem.codigo === "PRODUTO_INDISPONIVEL"
  ) {
    return unavailableInOrder(outcome.problem, order).length > 0
      ? outcome
      : null;
  }
  return kept.version === versionOf(order) ? outcome : null;
}

// Sends the order and keeps the outcome. Every refusal and every failure
// reads the order again, so the status on screen is always the server's.
export function useOrderSubmission({
  client,
  order,
  onSent,
}: UseOrderSubmissionOptions) {
  const queryClient = useQueryClient();
  const [kept, setKept] = useState<KeptOutcome | null>(null);
  const { mutateAsync, isPending } = useMutation({
    mutationFn: (body: SubmitOrderBody) => submitOrder(client, order.id, body),
  });
  const options = orderQueryOptions(client, order.id);
  // One submission at a time, even before the button is disabled.
  const running = useRef(false);

  // Writes the server's answer; a poll still waiting for an older answer is
  // cancelled first, so it cannot overwrite this one.
  async function write(current: Order | null) {
    await queryClient.cancelQueries({ queryKey: options.queryKey });
    queryClient.setQueryData(options.queryKey, current);
  }

  // The order as the server has it now; undefined when it cannot be read.
  // A failed read must not turn the screen into the load error and hide the
  // outcome, so it goes around the query and only a success updates it.
  async function readAgain(): Promise<Order | null | undefined> {
    let current;
    try {
      current = await getOrder(client, order.id);
    } catch {
      return undefined;
    }
    await write(current);
    return current;
  }

  // Keeps the outcome for the order as the cache holds it now.
  function setOutcome(next: SubmissionOutcome | null) {
    setKept(
      next === null
        ? null
        : {
            outcome: next,
            version: versionOf(
              queryClient.getQueryData<Order | null>(options.queryKey),
            ),
          },
    );
  }

  // Without a body, the confirmed total is the one on screen: the saved
  // order's, because "Enviar ao ERP" waits for the save.
  async function submit(body?: SubmitOrderBody) {
    if (running.current) {
      return;
    }
    running.current = true;
    try {
      await send(body ?? { totalConfirmadoCentavos: order.totalCentavos });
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
      await write(result.order);
      setOutcome(null);
      onSent(sentNotice(result.order.numeroErp));
      return;
    }
    const { problem } = result;
    const current = await readAgain();
    if (current?.status === "ENVIADO_AO_ERP") {
      // Another tab or device finished the send: the order is in the ERP.
      setOutcome(null);
      onSent(sentNotice(current.numeroErp));
      return;
    }
    if (current === undefined && problem.codigo === "JA_EM_ENVIO") {
      // The order could not be read: the refusal tells its status, so the
      // screen shows the send in progress and reads the order again.
      queryClient.setQueryData<Order | null>(options.queryKey, (cached) =>
        cached ? { ...cached, status: problem.statusPedido } : cached,
      );
    }
    setOutcome({ kind: "refused", problem });
  }

  // "Voltar ao pedido" in the price dialog: nothing is sent.
  function dismiss() {
    setOutcome(null);
    void readAgain();
  }

  // The outcome of the latest send, while it still applies to the order.
  const outcome = stillApplies(kept, order);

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

// Whether the order has been in ENVIANDO for more than 3 minutes by the
// server's clock, which wrote the history, checked again at the pace the
// order is read.
export function useSendingTooLong(
  client: ApiClient,
  order: Order,
  checkEveryMs: number,
) {
  const sending = order.status === "ENVIANDO";
  const [now, setNow] = useState(() => client.serverNow());

  useEffect(() => {
    if (!sending) {
      return;
    }
    const timer = setInterval(() => {
      setNow(client.serverNow());
    }, checkEveryMs);
    return () => {
      clearInterval(timer);
    };
  }, [client, sending, checkEveryMs]);

  return sending && now - sendingSince(order) > SENDING_TOO_LONG_MS;
}
