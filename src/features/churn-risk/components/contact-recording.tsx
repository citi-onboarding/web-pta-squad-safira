import { useRef } from "react";

import { Banner } from "@/shared/components/ui/banner";

import { focusFirst, focusRecordedContact } from "../lib/contact-focus";
import type { ContactRecordingState } from "../lib/use-contact-recording";
import { ContactDialog } from "./contact-dialog";

// The message after a contact is sent and the dialog "Registrar contato".
// Once the dialog closes, the focus goes to the recorded contact or, after a
// refusal, to the message.
export function ContactRecording({
  recording,
}: {
  recording: ContactRecordingState;
}) {
  const noticeRef = useRef<HTMLDivElement>(null);

  function moveFocus(): boolean {
    const target = recording.focusTarget;
    recording.focusDone();
    if (target === null) {
      return false;
    }
    if (target.kind === "notice") {
      return focusFirst(noticeRef.current ? [noticeRef.current] : []);
    }
    return focusRecordedContact(document, target.riscoId);
  }

  return (
    <>
      {recording.notice ? (
        <div ref={noticeRef} tabIndex={-1} className="outline-none">
          <Banner tone="info">{recording.notice}</Banner>
        </div>
      ) : null}
      <ContactDialog
        item={recording.item}
        draft={recording.draft}
        showErrors={recording.showErrors}
        recording={recording.recording}
        failed={recording.failed}
        onDraftChange={recording.changeDraft}
        onCancel={recording.cancel}
        onConfirm={recording.confirm}
        onCloseFocus={moveFocus}
      />
    </>
  );
}
