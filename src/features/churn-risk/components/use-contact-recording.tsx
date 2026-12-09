import { useRef, useState } from "react";

import { Banner } from "@/shared/components/ui/banner";
import type { ApiClient } from "@/shared/lib/api/create-client";

import { CONTACT_FOCUS_ATTRIBUTE } from "../lib/contact-focus";
import { EMPTY_CONTACT_DRAFT, contactInput } from "../lib/contact-draft";
import type { ContactDraft } from "../lib/contact-draft";
import { useRecordChurnRiskContact } from "../queries/churn-risk-query";
import type { ChurnRiskListItem } from "../types/churn-risk";
import { contactNotice } from "../types/churn-risk-messages";
import { ContactDialog } from "./contact-dialog";

const NOTICE = Symbol("notice");

// The list shows each client twice (table and phone cards); the hidden copy
// cannot take the focus, so the first one that does wins.
function focusFirst(elements: Iterable<HTMLElement>): boolean {
  for (const element of elements) {
    element.focus();
    if (document.activeElement === element) {
      return true;
    }
  }
  return false;
}

type ContactRecordingOptions = {
  // After a refusal (409 or 404): the risk may have changed, so a screen
  // that shows it, like the client profile, reads it again.
  onRefused?: () => void;
};

// The flow of "Registrar contato", shared by the page "Clientes em risco",
// the client profile and the salesperson's block: the dialog, the message
// after the answer, and the focus.
export function useContactRecording(
  client: ApiClient,
  { onRefused }: ContactRecordingOptions = {},
) {
  const recordContact = useRecordChurnRiskContact(client);
  const [item, setItem] = useState<ChurnRiskListItem | null>(null);
  const [draft, setDraft] = useState<ContactDraft>(EMPTY_CONTACT_DRAFT);
  const [showErrors, setShowErrors] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const noticeRef = useRef<HTMLDivElement>(null);
  const focusTarget = useRef<string | typeof NOTICE | null>(null);

  function start(chosen: ChurnRiskListItem) {
    recordContact.reset();
    setDraft(EMPTY_CONTACT_DRAFT);
    setShowErrors(false);
    setItem(chosen);
  }

  function handleConfirm() {
    const input = item && contactInput(draft);
    if (!item || !input) {
      setShowErrors(true);
      return;
    }
    recordContact.mutate(
      { riscoId: item.riscoId, input },
      {
        onSuccess: (result) => {
          focusTarget.current =
            result.kind === "recorded" ? item.riscoId : NOTICE;
          setNotice(contactNotice(result.kind, item.cliente.razaoSocial));
          setItem(null);
          if (result.kind !== "recorded") {
            onRefused?.();
          }
        },
      },
    );
  }

  function moveFocus(): boolean {
    const target = focusTarget.current;
    focusTarget.current = null;
    if (target === null) {
      return false;
    }
    if (target === NOTICE) {
      return focusFirst(noticeRef.current ? [noticeRef.current] : []);
    }
    return focusFirst(
      document.querySelectorAll<HTMLElement>(
        `[${CONTACT_FOCUS_ATTRIBUTE}="${CSS.escape(target)}"]`,
      ),
    );
  }

  return {
    start,
    clearNotice: () => {
      setNotice(null);
    },
    notice: notice ? (
      <div ref={noticeRef} tabIndex={-1} className="outline-none">
        <Banner tone="info">{notice}</Banner>
      </div>
    ) : null,
    dialog: (
      <ContactDialog
        item={item}
        draft={draft}
        showErrors={showErrors}
        recording={recordContact.isPending}
        failed={recordContact.isError}
        onDraftChange={setDraft}
        onCancel={() => {
          setItem(null);
        }}
        onConfirm={handleConfirm}
        onCloseFocus={moveFocus}
      />
    ),
  };
}
