import { useState } from "react";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { useRecordChurnRiskContact } from "../queries/churn-risk-query";
import type { ChurnRiskListItem } from "../types/churn-risk";
import { contactNotice } from "../types/churn-risk-messages";
import { EMPTY_CONTACT_DRAFT, contactInput } from "./contact-draft";
import type { ContactDraft } from "./contact-draft";

// Where the focus goes once the dialog closes: the recorded contact of a
// risk, or the message of a refusal.
export type ContactFocusTarget =
  { kind: "contact"; riscoId: string } | { kind: "notice" };

type ContactRecordingOptions = {
  // After a refusal (409 or 404): the risk may have changed, so a screen
  // that shows it, like the client profile, reads it again.
  onRefused?: () => void;
};

// The state of "Registrar contato", shared by the page "Clientes em risco",
// the client profile and the salesperson's block: the client in the dialog,
// the draft, the mutation, the message after the answer and where the focus
// goes. `ContactRecording` renders it.
export function useContactRecording(
  client: ApiClient,
  { onRefused }: ContactRecordingOptions = {},
) {
  const recordContact = useRecordChurnRiskContact(client);
  const [item, setItem] = useState<ChurnRiskListItem | null>(null);
  const [draft, setDraft] = useState<ContactDraft>(EMPTY_CONTACT_DRAFT);
  const [showErrors, setShowErrors] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [focusTarget, setFocusTarget] = useState<ContactFocusTarget | null>(
    null,
  );

  function start(chosen: ChurnRiskListItem) {
    recordContact.reset();
    setDraft(EMPTY_CONTACT_DRAFT);
    setShowErrors(false);
    setItem(chosen);
  }

  function confirm() {
    const input = item && contactInput(draft);
    if (!item || !input) {
      setShowErrors(true);
      return;
    }
    recordContact.mutate(
      { riscoId: item.riscoId, input },
      {
        onSuccess: (result) => {
          setFocusTarget(
            result.kind === "recorded"
              ? { kind: "contact", riscoId: item.riscoId }
              : { kind: "notice" },
          );
          setNotice(contactNotice(result.kind, item.cliente.razaoSocial));
          setItem(null);
          if (result.kind !== "recorded") {
            onRefused?.();
          }
        },
      },
    );
  }

  return {
    item,
    draft,
    showErrors,
    recording: recordContact.isPending,
    failed: recordContact.isError,
    notice,
    focusTarget,
    start,
    confirm,
    cancel: () => {
      setItem(null);
    },
    changeDraft: setDraft,
    clearNotice: () => {
      setNotice(null);
    },
    // The focus was placed (or there was nowhere to place it).
    focusDone: () => {
      setFocusTarget(null);
    },
  };
}

export type ContactRecordingState = ReturnType<typeof useContactRecording>;
