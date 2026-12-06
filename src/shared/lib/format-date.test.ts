import { describe, expect, it } from "vitest";

import { formatDate } from "./format-date";

describe("formatDate", () => {
  it("shows a calendar date from the API (YYYY-MM-DD) as DD/MM/YYYY", () => {
    expect(formatDate("2026-11-17")).toBe("17/11/2026");
  });

  it("does not move the day with the time zone", () => {
    expect(formatDate("2026-01-01")).toBe("01/01/2026");
  });

  it("rejects a value that is not a calendar date", () => {
    expect(() => formatDate("17/11/2026")).toThrow(TypeError);
  });
});
