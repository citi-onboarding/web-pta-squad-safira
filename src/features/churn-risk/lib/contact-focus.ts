// Marks the text of a recorded contact with its risk id, so the focus can
// move to it once the dialog closes: the button that opened the dialog no
// longer exists.
const CONTACT_FOCUS_ATTRIBUTE = "data-contact-of";

export function contactFocusProps(riscoId: string) {
  return { [CONTACT_FOCUS_ATTRIBUTE]: riscoId, tabIndex: -1 };
}

// The list shows each client twice (table and phone cards); the hidden copy
// cannot take the focus, so the first one that does wins.
export function focusFirst(elements: Iterable<HTMLElement>): boolean {
  for (const element of elements) {
    element.focus();
    if (element.ownerDocument.activeElement === element) {
      return true;
    }
  }
  return false;
}

// Moves the focus to the recorded contact of a risk, wherever the screen
// shows it (the list, the profile or the salesperson's block). Returns
// whether some copy took it.
export function focusRecordedContact(
  root: ParentNode,
  riscoId: string,
): boolean {
  return focusFirst(
    root.querySelectorAll<HTMLElement>(
      `[${CONTACT_FOCUS_ATTRIBUTE}="${CSS.escape(riscoId)}"]`,
    ),
  );
}
