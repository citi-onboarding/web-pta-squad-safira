// Marks the text of a recorded contact with its risk id, so the focus can
// move to it once the dialog closes: the button that opened the dialog no
// longer exists.
export const CONTACT_FOCUS_ATTRIBUTE = "data-contact-of";

export function contactFocusProps(riscoId: string) {
  return { [CONTACT_FOCUS_ATTRIBUTE]: riscoId, tabIndex: -1 };
}
