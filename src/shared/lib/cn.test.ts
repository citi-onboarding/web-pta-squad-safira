import { describe, expect, it } from "vitest";

import { cn } from "./cn";

describe("cn", () => {
  it.each([
    [
      "text-body font-medium text-primary",
      "text-body font-medium text-primary",
    ],
    ["text-caption text-muted", "text-caption text-muted"],
    ["text-title-1 text-foreground", "text-title-1 text-foreground"],
  ])("keeps the type scale size next to a text color (%s)", (input, output) => {
    expect(cn(input)).toBe(output);
  });

  it("lets the last type scale size win", () => {
    expect(cn("text-body text-primary", "text-caption")).toBe(
      "text-primary text-caption",
    );
  });
});
