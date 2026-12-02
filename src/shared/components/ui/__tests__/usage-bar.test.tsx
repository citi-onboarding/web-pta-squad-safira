import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { UsageBar } from "../usage-bar";

function fill(container: HTMLElement) {
  const bar = container.querySelector("[data-slot='usage-bar']");
  const inner = bar?.firstElementChild;
  if (!(bar instanceof HTMLElement) || !(inner instanceof HTMLElement)) {
    throw new Error("No usage bar rendered.");
  }
  return { bar, inner };
}

describe("UsageBar", () => {
  it("fills the share of the available amount that is used", () => {
    const { container } = render(<UsageBar used={250} available={1_000} />);
    const { bar, inner } = fill(container);

    expect(bar).toHaveAttribute("aria-hidden", "true");
    expect(inner.style.width).toBe("25%");
    expect(bar).toHaveAttribute("data-over", "false");
  });

  it("is full and marked over when the use passes the available amount", () => {
    const { container } = render(<UsageBar used={1_500} available={1_000} />);
    const { bar, inner } = fill(container);

    expect(inner.style.width).toBe("100%");
    expect(bar).toHaveAttribute("data-over", "true");
    expect(inner).toHaveClass("bg-danger");
  });

  it("is full and over when nothing is available", () => {
    const { container } = render(<UsageBar used={100} available={-500} />);
    const { bar, inner } = fill(container);

    expect(inner.style.width).toBe("100%");
    expect(bar).toHaveAttribute("data-over", "true");
  });

  it("is empty when nothing is used", () => {
    const { container } = render(<UsageBar used={0} available={1_000} />);

    expect(fill(container).inner.style.width).toBe("0%");
  });
});
