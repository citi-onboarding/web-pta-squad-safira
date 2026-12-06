import type { ApiClient } from "@/shared/lib/api/create-client";

import { useSendingTooLong } from "../queries/use-order-submission";
import type { useOrderSubmission } from "../queries/use-order-submission";
import type { Order } from "../types/orders";
import { PriceChangeModal } from "./price-change-modal";
import { SubmissionBanner } from "./submission-banner";

type SubmissionPanelProps = {
  client: ApiClient;
  order: Order;
  submission: ReturnType<typeof useOrderSubmission>;
  // Pause between reads of an order in ENVIANDO.
  pollIntervalMs: number;
  // Removes an item by its ERP code (the order screen only).
  onRemove?: (codigoErp: string) => void;
  removeDisabled?: boolean;
  readOnly?: boolean;
};

// What the order screen and the order page show about the submission: the
// banner and the price dialog.
export function SubmissionPanel({
  client,
  order,
  submission,
  pollIntervalMs,
  onRemove,
  removeDisabled,
  readOnly = false,
}: SubmissionPanelProps) {
  const tooLong = useSendingTooLong(client, order, pollIntervalMs);

  return (
    <>
      <SubmissionBanner
        order={order}
        outcome={submission.outcome}
        sending={submission.sending}
        tooLong={tooLong}
        onRetry={readOnly ? undefined : () => void submission.submit()}
        onRemove={onRemove}
        removeDisabled={removeDisabled}
      />
      {!readOnly && (
        <PriceChangeModal
          problem={submission.pricesChanged}
          sending={submission.sending}
          onConfirm={(totalConfirmadoCentavos) =>
            void submission.submit({ totalConfirmadoCentavos })
          }
          onBack={submission.dismiss}
        />
      )}
    </>
  );
}
