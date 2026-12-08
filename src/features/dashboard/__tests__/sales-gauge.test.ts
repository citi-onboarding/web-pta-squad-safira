import { describe, expect, it } from "vitest";

import { gaugeReading } from "../lib/sales-gauge";

describe("gaugeReading", () => {
  it("scales to 25% above the larger week, rounded up to R$ 100.000", () => {
    const reading = gaugeReading(41_234_500, 38_000_000);

    expect(reading.scaleCentavos).toBe(60_000_000);
    expect(reading.current).toBeCloseTo(0.6872, 4);
    expect(reading.previous).toBeCloseTo(0.6333, 4);
  });

  it("uses the previous week when it was the larger one", () => {
    const reading = gaugeReading(20_000_000, 50_000_000);

    expect(reading.scaleCentavos).toBe(70_000_000);
    expect(reading.previous).toBeCloseTo(0.7143, 4);
  });

  it("keeps a scale of R$ 100.000 when both weeks are small or empty", () => {
    expect(gaugeReading(0, 0)).toEqual({
      scaleCentavos: 10_000_000,
      current: 0,
      previous: 0,
    });
    expect(gaugeReading(112_500, 100_000).scaleCentavos).toBe(10_000_000);
  });

  it("keeps negative weeks at the start of the arc", () => {
    expect(gaugeReading(-5_000, 100_000)).toMatchObject({
      current: 0,
      previous: 0.01,
    });
  });
});
