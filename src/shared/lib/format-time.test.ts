import { describe, expect, it } from "vitest";

import { parseAbsolute } from "./datetime";
import { formatTime } from "./format-time";

describe("formatTime", () => {
  it("shows the time in Recife as HH:MM", () => {
    expect(formatTime(parseAbsolute("2026-12-01T17:05:00Z"))).toBe("14:05");
  });

  it("pads the hour and the minute with zeros", () => {
    expect(formatTime(parseAbsolute("2026-03-05T11:07:00Z"))).toBe("08:07");
  });

  it("uses 00 at midnight in Recife", () => {
    expect(formatTime(parseAbsolute("2026-12-01T03:00:00Z"))).toBe("00:00");
  });
});
