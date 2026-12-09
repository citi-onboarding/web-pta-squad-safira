import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useId, useRef, useState } from "react";

import { Banner } from "@/shared/components/ui/banner";
import { Button } from "@/shared/components/ui/button";
import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";

import { discardTriage } from "../api/discard-triage";
import { triageQueryOptions } from "../queries/triage-query";
import { DISCARD_FAILED } from "../types/triage-messages";

// "Descartar", asked on the screen first (no browser dialog).
export function DiscardTriageAction({
  client,
  triageId,
}: {
  client: ApiClient;
  triageId: string;
}) {
  const queryClient = useQueryClient();
  const [asking, setAsking] = useState(false);
  const questionRef = useRef<HTMLHeadingElement>(null);
  const questionId = useId();
  const key = triageQueryOptions(client, triageId).queryKey;

  const discard = useMutation({
    mutationFn: () => discardTriage(client, triageId),
    onSuccess: (updated) => {
      queryClient.setQueryData(key, updated);
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 409) {
        void queryClient.invalidateQueries({ queryKey: key });
      }
    },
  });

  useEffect(() => {
    if (asking) {
      questionRef.current?.focus();
    }
  }, [asking]);

  const failed =
    discard.isError &&
    !(discard.error instanceof ApiError && discard.error.status === 409);

  return (
    <div className="flex flex-col gap-2">
      {asking ? (
        <div
          role="group"
          aria-labelledby={questionId}
          className="flex flex-col gap-3 rounded-tile border border-foreground px-4 py-3"
        >
          <h2
            id={questionId}
            ref={questionRef}
            tabIndex={-1}
            className="text-body font-semibold outline-none"
          >
            Descartar esta triagem?
          </h2>
          <p className="text-body">
            O documento fica registrado como descartado.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button
              variant="secondary"
              loading={discard.isPending}
              onClick={() => {
                discard.mutate();
              }}
            >
              Descartar
            </Button>
            <Button
              disabled={discard.isPending}
              onClick={() => {
                setAsking(false);
              }}
            >
              Voltar
            </Button>
          </div>
        </div>
      ) : (
        <Button
          variant="secondary"
          className="self-start"
          onClick={() => {
            setAsking(true);
          }}
        >
          Descartar
        </Button>
      )}
      {failed ? <Banner tone="error">{DISCARD_FAILED}</Banner> : null}
    </div>
  );
}
