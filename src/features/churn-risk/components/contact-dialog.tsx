import { Banner } from "@/shared/components/ui/banner";
import { Modal } from "@/shared/components/ui/modal";

import {
  CONTACT_FAILED,
  RECORD_CONTACT,
  confirmContact,
} from "../types/churn-risk-messages";
import type { ChurnRiskListItem } from "../types/churn-risk";

type ContactDialogProps = {
  // The client whose contact is being recorded; null closes the dialog.
  item: ChurnRiskListItem | null;
  recording: boolean;
  failed: boolean;
  onCancel: () => void;
  onConfirm: (item: ChurnRiskListItem) => void;
};

// The record cannot be edited or deleted, so it is confirmed first.
export function ContactDialog({
  item,
  recording,
  failed,
  onCancel,
  onConfirm,
}: ContactDialogProps) {
  return (
    <Modal
      open={item !== null}
      onOpenChange={(open) => {
        if (!open) {
          onCancel();
        }
      }}
      title={RECORD_CONTACT}
      description={item ? confirmContact(item.cliente.razaoSocial) : undefined}
      actionLabel={RECORD_CONTACT}
      actionLoading={recording}
      onAction={() => {
        if (item) {
          onConfirm(item);
        }
      }}
    >
      {failed ? <Banner tone="error">{CONTACT_FAILED}</Banner> : null}
    </Modal>
  );
}
