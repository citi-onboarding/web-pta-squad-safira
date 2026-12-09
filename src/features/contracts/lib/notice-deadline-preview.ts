import { displayDate, parseDisplayDate, parseWholeDays } from "./contract-form";

const MAX_NOTICE_DAYS = 3650;
const DAY_MS = 86_400_000;

// The end date minus the notice period in calendar days (RN-11), counted in
// UTC so no daylight saving change moves it to another day.
export function noticeDeadline(fim: string, avisoPrevioDias: number): string {
  const end = Date.parse(`${fim}T00:00:00Z`);
  return new Date(end - avisoPrevioDias * DAY_MS).toISOString().slice(0, 10);
}

// The deadline the form shows while the manager edits, as dd/mm/aaaa; `null`
// while the end date or the notice period is missing or invalid. Only a
// preview: the server computes and stores the deadline (RN-19).
export function noticeDeadlinePreview(
  fimText: string,
  avisoText: string,
): string | null {
  const fim = parseDisplayDate(fimText);
  const aviso = parseWholeDays(avisoText);
  if (fim === null || aviso === null || aviso > MAX_NOTICE_DAYS) {
    return null;
  }
  const deadline = noticeDeadline(fim, aviso);
  // Before the year 1 the server refuses the contract (a 400 on `fim`).
  return /^\d{4}-\d{2}-\d{2}$/.test(deadline) && deadline >= "0001-01-01"
    ? displayDate(deadline)
    : null;
}
