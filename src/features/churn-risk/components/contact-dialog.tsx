import { Banner } from "@/shared/components/ui/banner";
import { Modal } from "@/shared/components/ui/modal";
import { SelectField } from "@/shared/components/ui/select-field";
import { TextAreaField } from "@/shared/components/ui/text-area-field";

import type { ContactDraft } from "../lib/contact-draft";
import { CONTACT_OUTCOMES, NEXT_ACTION_MAX_LENGTH } from "../types/churn-risk";
import type {
  ChurnContactOutcome,
  ChurnRiskListItem,
} from "../types/churn-risk";
import {
  CHOOSE_OUTCOME,
  CONTACT_FAILED,
  NEXT_ACTION_HINT,
  NEXT_ACTION_LABEL,
  NEXT_ACTION_REQUIRED,
  OUTCOME_LABEL,
  OUTCOME_LABELS,
  OUTCOME_REQUIRED,
  RECORD_CONTACT,
  contactDialogText,
} from "../types/churn-risk-messages";

type ContactDialogProps = {
  // The client whose contact is being recorded; null closes the dialog.
  item: ChurnRiskListItem | null;
  draft: ContactDraft;
  // After a confirmation with a missing field.
  showErrors: boolean;
  recording: boolean;
  failed: boolean;
  onDraftChange: (draft: ContactDraft) => void;
  onCancel: () => void;
  onConfirm: () => void;
  onCloseFocus: () => boolean;
};

const OUTCOME_OPTIONS = [
  { value: "", label: CHOOSE_OUTCOME },
  ...CONTACT_OUTCOMES.map((outcome) => ({
    value: outcome,
    label: OUTCOME_LABELS[outcome],
  })),
];

// The attempt to reach the client: its result and the next action (question
// 20). The record cannot be edited or deleted, so the dialog says so.
export function ContactDialog({
  item,
  draft,
  showErrors,
  recording,
  failed,
  onDraftChange,
  onCancel,
  onConfirm,
  onCloseFocus,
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
      description={
        item ? contactDialogText(item.cliente.razaoSocial) : undefined
      }
      actionLabel={RECORD_CONTACT}
      actionLoading={recording}
      onAction={onConfirm}
      onCloseFocus={onCloseFocus}
    >
      <div className="flex flex-col gap-4">
        <SelectField
          label={OUTCOME_LABEL}
          options={OUTCOME_OPTIONS}
          value={draft.resultado}
          error={
            showErrors && draft.resultado === "" ? OUTCOME_REQUIRED : undefined
          }
          disabled={recording}
          onChange={(event) => {
            onDraftChange({
              ...draft,
              resultado: event.target.value as ChurnContactOutcome | "",
            });
          }}
        />
        <TextAreaField
          label={NEXT_ACTION_LABEL}
          hint={NEXT_ACTION_HINT}
          maxLength={NEXT_ACTION_MAX_LENGTH}
          value={draft.proximaAcao}
          error={
            showErrors && draft.proximaAcao.trim() === ""
              ? NEXT_ACTION_REQUIRED
              : undefined
          }
          disabled={recording}
          onChange={(event) => {
            onDraftChange({ ...draft, proximaAcao: event.target.value });
          }}
        />
        {failed ? <Banner tone="error">{CONTACT_FAILED}</Banner> : null}
      </div>
    </Modal>
  );
}
