const SCALE_STEP_CENTAVOS = 10_000_000;

export type GaugeReading = {
  scaleCentavos: number;
  current: number;
  previous: number;
};

// DESIGN.md "Weekly revenue gauge": 25% above the larger week, rounded up to
// the next R$ 100.000. Same rule as the manager app.
export function gaugeReading(
  currentCentavos: number,
  previousCentavos: number,
): GaugeReading {
  const larger = Math.max(currentCentavos, previousCentavos);
  const scaleCentavos = Math.max(
    SCALE_STEP_CENTAVOS,
    Math.ceil((larger * 1.25) / SCALE_STEP_CENTAVOS) * SCALE_STEP_CENTAVOS,
  );
  const onArc = (value: number) =>
    Math.min(Math.max(value / scaleCentavos, 0), 1);

  return {
    scaleCentavos,
    current: onArc(currentCentavos),
    previous: onArc(previousCentavos),
  };
}
