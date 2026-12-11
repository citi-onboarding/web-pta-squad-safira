import { describe, expect, it } from "vitest";

import { expiredContractMessage } from "./expired-contract";

describe("expiredContractMessage", () => {
  it("writes the card's text with the date as dd/mm/aaaa", () => {
    expect(expiredContractMessage("2026-12-09")).toBe(
      "Contrato do cliente vencido em 09/12/2026. O pedido não pode ser enviado até a renovação do contrato. Fale com a gerente comercial.",
    );
  });
});
