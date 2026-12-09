import { NOT_PDF, TOO_LARGE } from "../types/triage-messages";

// ADR 0004: up to 5 MiB. The server decides everything else, such as pages.
export const MAX_UPLOAD_BYTES = 5_242_880;

// Why the page refuses the file before sending it; `null` when it may go.
export function uploadFileProblem(file: File): string | null {
  const isPdf =
    file.type === "application/pdf" ||
    (file.type === "" && file.name.toLowerCase().endsWith(".pdf"));
  if (!isPdf) {
    return NOT_PDF;
  }
  return file.size > MAX_UPLOAD_BYTES ? TOO_LARGE : null;
}
