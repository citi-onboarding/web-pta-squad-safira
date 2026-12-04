import { parseAbsolute } from "@/shared/lib/datetime";

// A date and time of the order contracts as a timestamp. The contracts
// (`z.iso.datetime({ offset: true })`) accept any number of digits in the
// fraction of a second, while `parseAbsolute` accepts at most three, so the
// fraction is cut to milliseconds first; that never changes the minute.
export function apiTimestamp(text: string): number {
  return parseAbsolute(text.replace(/(\.\d{3})\d+/, "$1"));
}
