const timeFormat = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Recife",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

// Shows a moment as HH:MM in DistriLux's own time (Recife), like
// `formatDateTime` without the date.
export function formatTime(timestamp: number): string {
  const parts = Object.fromEntries(
    timeFormat.formatToParts(timestamp).map((part) => [part.type, part.value]),
  );

  return `${parts.hour}:${parts.minute}`;
}
