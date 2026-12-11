import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ExpiredContractBanner } from "../expired-contract-banner";

describe("ExpiredContractBanner", () => {
  it("warns with the date as information", () => {
    render(<ExpiredContractBanner date="2026-12-09" />);

    expect(screen.getByRole("status")).toHaveTextContent(
      "Contrato do cliente vencido em 09/12/2026.",
    );
  });

  it("renders nothing without a date", () => {
    const { container } = render(<ExpiredContractBanner date={null} />);

    expect(container).toBeEmptyDOMElement();
  });
});
