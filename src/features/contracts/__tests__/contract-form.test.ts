import { describe, expect, it } from "vitest";

import {
  displayDate,
  formatReais,
  initialFormValues,
  newContractBody,
  parseDisplayDate,
  parseReais,
  parseWholeDays,
  validateContractForm,
} from "../lib/contract-form";
import type { ContractFormValues } from "../lib/contract-form";
import {
  noticeDeadline,
  noticeDeadlinePreview,
} from "../lib/notice-deadline-preview";
import { CLIENT_C9001 } from "./contract-test-data";

function values(
  overrides: Partial<ContractFormValues> = {},
): ContractFormValues {
  return {
    numero: "CT-EX-01",
    cliente: CLIENT_C9001,
    inicio: "15/01/2026",
    fim: "14/01/2027",
    avisoPrevioDias: "30",
    antecedenciaAvisoDias: "30",
    renovacaoAutomatica: false,
    prazoPagamentoDias: "",
    volumeMinimo: "",
    temAditivo: false,
    ...overrides,
  };
}

describe("dates", () => {
  it.each([
    ["15/01/2026", "2026-01-15"],
    ["29/02/2028", "2028-02-29"],
    [" 01/12/2026 ", "2026-12-01"],
  ])("reads %j as %s", (text, iso) => {
    expect(parseDisplayDate(text)).toBe(iso);
  });

  it.each([
    "",
    "2026-01-15",
    "15/1/2026",
    "31/02/2026",
    "29/02/2027",
    "00/01/2026",
    "15/13/2026",
    "15/01/26",
    "01/01/0000",
  ])("refuses %j", (text) => {
    expect(parseDisplayDate(text)).toBeNull();
  });

  it("shows an API date as dd/mm/aaaa", () => {
    expect(displayDate("2027-01-14")).toBe("14/01/2027");
  });
});

describe("numbers", () => {
  it.each([
    ["30", 30],
    ["0", 0],
    [" 45 ", 45],
  ])("reads %j as %d days", (text, days) => {
    expect(parseWholeDays(text)).toBe(days);
  });

  it.each(["", "-1", "2,5", "abc", "1e2"])("refuses %j as days", (text) => {
    expect(parseWholeDays(text)).toBeNull();
  });

  it.each([
    ["12.500,00", 1_250_000],
    ["R$ 1.234,56", 123_456],
    ["1234,5", 123_450],
    ["1234", 123_400],
    ["0,99", 99],
  ])("reads %j as %d cents", (text, cents) => {
    expect(parseReais(text)).toBe(cents);
  });

  it.each(["", "abc", "1.23", "12,345", "-5,00", "1.2345,00"])(
    "refuses %j as reais",
    (text) => {
      expect(parseReais(text)).toBeNull();
    },
  );

  it("writes cents as reais for the field", () => {
    expect(formatReais(1_250_000)).toBe("12.500,00");
  });
});

describe("noticeDeadline", () => {
  it.each([
    ["2027-01-14", 30, "2026-12-15"],
    ["2027-01-14", 60, "2026-11-15"],
    ["2028-03-01", 1, "2028-02-29"],
    ["2026-12-31", 0, "2026-12-31"],
  ])("takes %s minus %d days to %s", (fim, days, deadline) => {
    expect(noticeDeadline(fim, days)).toBe(deadline);
  });
});

describe("noticeDeadlinePreview", () => {
  it("shows the deadline as dd/mm/aaaa", () => {
    expect(noticeDeadlinePreview("14/01/2027", "30")).toBe("15/12/2026");
  });

  it.each([
    ["", "30"],
    ["14/01/2027", ""],
    ["31/02/2027", "30"],
    ["14/01/2027", "-3"],
  ])("has no preview for %j and %j", (fim, aviso) => {
    expect(noticeDeadlinePreview(fim, aviso)).toBeNull();
  });
});

describe("validateContractForm", () => {
  it("accepts a complete contract", () => {
    expect(validateContractForm(values())).toEqual({});
  });

  it("asks for every required field", () => {
    expect(
      validateContractForm(
        values({
          numero: " ",
          cliente: null,
          inicio: "",
          fim: "",
          avisoPrevioDias: "",
        }),
      ),
    ).toEqual({
      numero: "Informe o número do contrato.",
      cliente: "Escolha o cliente.",
      inicio: "Informe a data no formato dd/mm/aaaa.",
      fim: "Informe a data no formato dd/mm/aaaa.",
      avisoPrevioDias: "Informe o aviso prévio em dias, de 0 a 3650.",
    });
  });

  it("refuses an end before the start", () => {
    expect(
      validateContractForm(values({ inicio: "15/01/2026", fim: "14/01/2026" })),
    ).toEqual({ fim: "O fim da vigência não pode ser antes do início." });
  });

  it("refuses a notice deadline before the year 1", () => {
    expect(
      validateContractForm(
        values({
          inicio: "01/01/0001",
          fim: "05/01/0001",
          avisoPrevioDias: "10",
        }),
      ),
    ).toEqual({
      fim: "Confira o fim da vigência: ele não pode ser antes do início, nem deixar a data limite antes do ano 1.",
    });
  });

  it("accepts a notice deadline on 01/01/0001", () => {
    expect(
      validateContractForm(
        values({
          inicio: "01/01/0001",
          fim: "05/01/0001",
          avisoPrevioDias: "4",
        }),
      ),
    ).toEqual({});
  });

  it.each([
    ["29", "A antecedência mínima é de 30 dias."],
    ["", "A antecedência mínima é de 30 dias."],
    ["3651", "A antecedência máxima é de 3650 dias."],
  ])("refuses a lead time of %j", (antecedencia, message) => {
    expect(
      validateContractForm(values({ antecedenciaAvisoDias: antecedencia })),
    ).toEqual({ antecedenciaAvisoDias: message });
  });

  it("refuses a notice period above 3650 days", () => {
    expect(validateContractForm(values({ avisoPrevioDias: "3651" }))).toEqual({
      avisoPrevioDias: "Informe o aviso prévio em dias, de 0 a 3650.",
    });
  });

  it("checks the optional fields only when filled", () => {
    expect(
      validateContractForm(
        values({ prazoPagamentoDias: "trinta", volumeMinimo: "muito" }),
      ),
    ).toEqual({
      prazoPagamentoDias: "Informe o prazo em dias ou deixe em branco.",
      volumeMinimo:
        "Informe o valor em reais, como 1.234,56, ou deixe em branco.",
    });
  });
});

describe("newContractBody", () => {
  it("sends the API shapes and leaves empty optional fields out", () => {
    expect(
      newContractBody(values(), {
        arquivo: "CT-EX-01.pdf",
        documentoId: "40000000-0000-4000-8000-000000000001",
      }),
    ).toEqual({
      numero: "CT-EX-01",
      clienteId: CLIENT_C9001.id,
      inicio: "2026-01-15",
      fim: "2027-01-14",
      avisoPrevioDias: 30,
      antecedenciaAvisoDias: 30,
      renovacaoAutomatica: false,
      temAditivo: false,
      arquivo: "CT-EX-01.pdf",
      documentoId: "40000000-0000-4000-8000-000000000001",
    });
  });

  it("sends the filled optional fields, the volume in cents, and never the deadline", () => {
    const body = newContractBody(
      values({
        numero: " CT-EX-02 ",
        prazoPagamentoDias: "28",
        volumeMinimo: "12.500,00",
        renovacaoAutomatica: true,
        temAditivo: true,
        antecedenciaAvisoDias: "60",
      }),
      { arquivo: "CT-EX-02.pdf" },
    );

    expect(body).toMatchObject({
      numero: "CT-EX-02",
      prazoPagamentoDias: 28,
      volumeMinimoCentavos: 1_250_000,
      renovacaoAutomatica: true,
      temAditivo: true,
      antecedenciaAvisoDias: 60,
    });
    expect(body).not.toHaveProperty("dataLimiteAviso");
    expect(body).not.toHaveProperty("documentoId");
  });
});

describe("initialFormValues", () => {
  it("shows an initial date that is not AAAA-MM-DD as it came", () => {
    const form = initialFormValues({
      inicio: "15/01/2026",
      fim: "2026-1-5",
      arquivo: "CT-EX-01.pdf",
    });

    expect(form.inicio).toBe("15/01/2026");
    expect(form.fim).toBe("2026-1-5");
  });
});
