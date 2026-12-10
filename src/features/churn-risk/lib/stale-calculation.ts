import { apiTimestamp } from "@/shared/lib/datetime";

const DAY_MS = 86_400_000;
const STALE_AFTER_DAYS = 7;

const recifeDay = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Recife",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

// The Recife calendar day of a moment, as days since 1970-01-01.
function recifeDayNumber(timestamp: number): number {
  return Date.parse(`${recifeDay.format(timestamp)}T00:00:00Z`) / DAY_MS;
}

// The weekly calculation did not run when the one shown is more than 7
// days before today, both days taken in Recife.
export function isStaleCalculation(calculadoEm: string, now: number): boolean {
  return (
    recifeDayNumber(now) - recifeDayNumber(apiTimestamp(calculadoEm)) >
    STALE_AFTER_DAYS
  );
}
