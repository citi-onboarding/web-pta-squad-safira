const CALENDAR_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

// A calendar date from the API (YYYY-MM-DD, such as a due date) as DD/MM/YYYY.
// It is not a moment in time, so no time zone can move it to another day.
export function formatDate(date: string): string {
  const match = CALENDAR_DATE.exec(date);

  if (!match) {
    throw new TypeError("Calendar dates must use YYYY-MM-DD.");
  }

  return `${match[3]}/${match[2]}/${match[1]}`;
}
