import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { RiskChip } from "../risk-chip";
import type { RiskChipValue } from "../risk-chip";

// DESIGN.md has no green or yellow and keeps red for errors: the bands and
// the late contact are told apart by the words, the fill and the icon.
const CASES: [RiskChipValue, string, string][] = [
  ["ALTO", "Risco alto", "filled"],
  ["MEDIO", "Risco médio", "tinted"],
  ["BAIXO", "Risco baixo", "outline"],
  ["CONTATO_ATRASADO", "Contato atrasado", "tinted"],
];

describe("RiskChip", () => {
  it.each(CASES)(
    "shows %s as the text %s with a hidden icon",
    (value, text) => {
      const { container } = render(<RiskChip value={value} />);

      expect(screen.getByText(text)).toBeVisible();
      expect(container.querySelector("svg")).toHaveAttribute(
        "aria-hidden",
        "true",
      );
    },
  );

  it.each(CASES)("draws %s with the %s look", (value, _text, appearance) => {
    const { container } = render(<RiskChip value={value} />);

    expect(container.firstElementChild).toHaveAttribute(
      "data-appearance",
      appearance,
    );
  });

  it("never uses the error look", () => {
    for (const [value] of CASES) {
      const { container, unmount } = render(<RiskChip value={value} />);
      expect(container.firstElementChild).not.toHaveAttribute(
        "data-appearance",
        "error",
      );
      unmount();
    }
  });

  it("uses a different icon for each value", () => {
    const icons = CASES.map(([value]) => {
      const { container, unmount } = render(<RiskChip value={value} />);
      const icon = container.querySelector("svg")?.getAttribute("class");
      unmount();
      return icon;
    });

    expect(new Set(icons).size).toBe(CASES.length);
  });
});
