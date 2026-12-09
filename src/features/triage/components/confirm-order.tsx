import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useId } from "react";
import { Link } from "react-router-dom";

import { Banner } from "@/shared/components/ui/banner";
import { Button } from "@/shared/components/ui/button";
import type { ApiClient } from "@/shared/lib/api/create-client";

import { openOrderFromDocument } from "../api/open-order-from-document";
import { saveDraftItems } from "../api/save-draft-items";
import { confirmBlock, reviewedLines } from "../lib/order-review";
import type { ItemReviews } from "../lib/order-review";
import { confirmProblem } from "../lib/triage-problems";
import { triageQueryOptions } from "../queries/triage-query";
import {
  ALREADY_ORDER,
  CLIENT_BLOCKED,
  CLIENT_INACTIVE,
  CONFIRM_FAILED,
  CONFIRM_NOTE,
  DOCUMENT_REFUSED,
  ITEMS_COPIED,
  ITEMS_NOT_COPIED,
} from "../types/triage-messages";
import type { TriageResult } from "../types/triage";

type ConfirmOrderProps = {
  client: ApiClient;
  result: TriageResult;
  reviews: ItemReviews;
  // Opens the order screen with the notice for the person.
  onOrderOpened: (orderId: string, notice: string) => void;
};

// "Confirmar e montar o pedido": opens a new draft from the document, copies
// the reviewed items, and opens the order screen (IA-03). The server checks
// the client, the portfolio, and the document again.
export function ConfirmOrder({
  client,
  result,
  reviews,
  onOrderOpened,
}: ConfirmOrderProps) {
  const queryClient = useQueryClient();
  const reasonId = useId();
  const block = confirmBlock(result, reviews);

  const confirm = useMutation({
    mutationFn: async () => {
      if (result.cliente === null) {
        throw new Error("A client is required to confirm the order.");
      }
      const order = await openOrderFromDocument(client, {
        clienteId: result.cliente.id,
        documentoId: result.id,
      });
      try {
        await saveDraftItems(
          client,
          order.id,
          reviewedLines(result.pedido?.itens ?? [], reviews),
        );
        return { orderId: order.id, notice: ITEMS_COPIED };
      } catch {
        // The document is already confirmed: the order opens anyway.
        return { orderId: order.id, notice: ITEMS_NOT_COPIED };
      }
    },
    onError: (error) => {
      // The client or the document changed: show the triage as it is now.
      if (confirmProblem(error) !== null) {
        void queryClient.invalidateQueries({
          queryKey: triageQueryOptions(client, result.id).queryKey,
        });
      }
    },
    onSuccess: ({ orderId, notice }) => {
      // The document is confirmed now; the next read shows it so.
      void queryClient.invalidateQueries({
        queryKey: triageQueryOptions(client, result.id).queryKey,
      });
      onOrderOpened(orderId, notice);
    },
  });

  const problem = confirm.isError ? confirmProblem(confirm.error) : null;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-3">
        <Button
          loading={confirm.isPending}
          disabled={block !== null}
          aria-describedby={block === null ? undefined : reasonId}
          onClick={() => {
            confirm.mutate();
          }}
        >
          Confirmar e montar o pedido
        </Button>
        {block === null ? null : (
          <p id={reasonId} className="text-body text-muted">
            {block}
          </p>
        )}
      </div>
      <p className="text-caption text-muted">{CONFIRM_NOTE}</p>
      {confirm.isError ? (
        <Banner tone="error">
          {problem === "DOCUMENTO_JA_CONFIRMADO" ? (
            <span className="flex flex-col gap-1">
              <span>{ALREADY_ORDER}</span>
              <Link
                to="/pedidos"
                className="font-semibold underline underline-offset-4"
              >
                Ver pedidos
              </Link>
            </span>
          ) : problem === "CLIENTE_BLOQUEADO" ? (
            CLIENT_BLOCKED
          ) : problem === "CLIENTE_INATIVO" ? (
            CLIENT_INACTIVE
          ) : problem === "DOCUMENTO_RECUSADO" ? (
            DOCUMENT_REFUSED
          ) : (
            CONFIRM_FAILED
          )}
        </Banner>
      ) : null}
    </div>
  );
}
