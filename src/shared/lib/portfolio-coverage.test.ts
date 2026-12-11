import { describe, expect, it } from "vitest";

import {
  coverageNotice,
  coveredSellerName,
  portfolioLabel,
} from "./portfolio-coverage";

const patricia = {
  id: "9d8c7b6a-5f4e-4d3c-8b2a-1f0e9d8c7b6a",
  vendedorNome: "Patrícia",
  codigoVendedor: "Patrícia Lins",
  fim: "2026-12-11",
};

describe("portfolio coverage", () => {
  it("names the covered salesperson of a client's code", () => {
    expect(coveredSellerName([patricia], "Patrícia Lins")).toBe("Patrícia");
  });

  it("names nobody for another code or without coverage", () => {
    expect(coveredSellerName([patricia], "Juliana Freitas")).toBeUndefined();
    expect(coveredSellerName([], "Patrícia Lins")).toBeUndefined();
  });

  it("writes the texts of the card", () => {
    expect(coverageNotice(patricia)).toBe(
      "Você está cobrindo a carteira de Patrícia até 11/12/2026.",
    );
    expect(portfolioLabel("Patrícia")).toBe("Carteira de Patrícia");
  });
});
