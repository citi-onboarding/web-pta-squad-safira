import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PortfolioLabel } from "../portfolio-label";

const coverages = [
  {
    id: "9d8c7b6a-5f4e-4d3c-8b2a-1f0e9d8c7b6a",
    vendedorNome: "Patrícia",
    codigoVendedor: "Patrícia Lins",
    fim: "2026-12-11",
  },
];

describe("PortfolioLabel", () => {
  it("names the owner of a covered portfolio", () => {
    render(
      <PortfolioLabel coverages={coverages} codigoVendedor="Patrícia Lins" />,
    );

    expect(screen.getByText("Carteira de Patrícia")).toBeInTheDocument();
  });

  it("renders nothing for a portfolio that is not covered", () => {
    const { container } = render(
      <PortfolioLabel coverages={coverages} codigoVendedor="Outro" />,
    );

    expect(container).toBeEmptyDOMElement();
  });
});
