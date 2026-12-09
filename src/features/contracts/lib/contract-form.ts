import { formatDate } from "@/shared/lib/format-date";

import type { ContractClient } from "@/shared/lib/contract-list";

import type { CreateContract } from "../types/contracts";
import { CONTRACT_SAVE_MESSAGES } from "./contract-messages";

// The server's limits (CreateContract in openapi.json, develop 088715e).
export const MAX_NOTICE_DAYS = 3650;
export const MIN_LEAD_DAYS = 30;
const MAX_LEAD_DAYS = 3650;
const MAX_INT = 2_147_483_647;

export const DEFAULT_LEAD_DAYS = MIN_LEAD_DAYS;

// The fields of the review, as the manager sees and types them: dates as
// dd/mm/aaaa and numbers as text, converted only to check and to send
// (design D5).
export type ContractFormValues = {
  numero: string;
  cliente: ContractClient | null;
  inicio: string;
  fim: string;
  avisoPrevioDias: string;
  antecedenciaAvisoDias: string;
  renovacaoAutomatica: boolean;
  prazoPagamentoDias: string;
  volumeMinimo: string;
  temAditivo: boolean;
};

export type ContractField = keyof ContractFormValues;

// What opens the review (the triage, IA-04): the values read from the PDF in
// the API's shapes, the PDF they came from, and, per field, the excerpt of the
// contract the value was read from. Any value may be missing.
export type ContractReviewValues = {
  numero?: string;
  cliente?: ContractClient | null;
  inicio?: string;
  fim?: string;
  avisoPrevioDias?: number;
  antecedenciaAvisoDias?: number;
  renovacaoAutomatica?: boolean;
  prazoPagamentoDias?: number | null;
  volumeMinimoCentavos?: number | null;
  temAditivo?: boolean;
  arquivo: string;
  documentoId?: string;
  trechos?: Partial<Record<ContractField, string>>;
};

export type ContractFormErrors = Partial<Record<ContractField, string>>;

const DISPLAY_DATE = /^(\d{2})\/(\d{2})\/(\d{4})$/;

// "15/01/2026" as "2026-01-15"; `null` for another format or a day that does
// not exist (31/02).
export function parseDisplayDate(text: string): string | null {
  const match = DISPLAY_DATE.exec(text.trim());
  if (!match) {
    return null;
  }
  const [, day, month, year] = match;
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  date.setUTCFullYear(Number(year));
  // The server takes no date before 01/01/0001.
  const exists =
    Number(year) >= 1 &&
    date.getUTCFullYear() === Number(year) &&
    date.getUTCMonth() === Number(month) - 1 &&
    date.getUTCDate() === Number(day);
  return exists ? `${year}-${month}-${day}` : null;
}

export function displayDate(iso: string): string {
  return formatDate(iso);
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 86_400_000;
const YEAR_ONE = Date.parse("0001-01-01T00:00:00Z");

// An initial date as the field shows it: an API date as dd/mm/aaaa, anything
// else as it came, for the manager to correct.
function initialDate(value: string | undefined): string {
  if (value === undefined) {
    return "";
  }
  return ISO_DATE.test(value) ? displayDate(value) : value;
}

// The server refuses a notice deadline before 01/01/0001.
function deadlineBeforeYearOne(fim: string, avisoPrevioDias: number): boolean {
  return Date.parse(`${fim}T00:00:00Z`) - avisoPrevioDias * DAY_MS < YEAR_ONE;
}

// Whole days, digits only: "30" is 30; "2,5", "-1" and "1e2" are not days.
export function parseWholeDays(text: string): number | null {
  const trimmed = text.trim();
  if (!/^\d+$/.test(trimmed)) {
    return null;
  }
  const days = Number(trimmed);
  return days <= MAX_INT ? days : null;
}

// Brazilian reais as cents: "12.500,00", "R$ 1.234,56", "1234,5" and "1234".
// The dot only groups thousands and the comma only starts the cents.
const REAIS = /^(?:R\$\s*)?(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?$/;

export function parseReais(text: string): number | null {
  const match = REAIS.exec(text.trim());
  if (!match) {
    return null;
  }
  const whole = Number(match[1].replaceAll(".", ""));
  const cents = Number((match[2] ?? "").padEnd(2, "0"));
  const total = whole * 100 + cents;
  return Number.isSafeInteger(total) && total <= MAX_INT ? total : null;
}

const REAIS_FORMAT = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatReais(cents: number): string {
  return REAIS_FORMAT.format(cents / 100);
}

// The form's starting values: the API shapes written as the fields show them.
export function initialFormValues(
  initial: ContractReviewValues,
): ContractFormValues {
  const optional = (value: number | null | undefined) =>
    value === null || value === undefined ? "" : String(value);
  return {
    numero: initial.numero ?? "",
    cliente: initial.cliente ?? null,
    inicio: initialDate(initial.inicio),
    fim: initialDate(initial.fim),
    avisoPrevioDias: optional(initial.avisoPrevioDias),
    antecedenciaAvisoDias: String(
      initial.antecedenciaAvisoDias ?? DEFAULT_LEAD_DAYS,
    ),
    renovacaoAutomatica: initial.renovacaoAutomatica ?? false,
    prazoPagamentoDias: optional(initial.prazoPagamentoDias),
    volumeMinimo:
      initial.volumeMinimoCentavos === null ||
      initial.volumeMinimoCentavos === undefined
        ? ""
        : formatReais(initial.volumeMinimoCentavos),
    temAditivo: initial.temAditivo ?? false,
  };
}

const DATE_MESSAGE = "Informe a data no formato dd/mm/aaaa.";

export function validateContractForm(
  values: ContractFormValues,
): ContractFormErrors {
  const errors: ContractFormErrors = {};

  if (values.numero.trim() === "") {
    errors.numero = "Informe o número do contrato.";
  }
  if (values.cliente === null) {
    errors.cliente = "Escolha o cliente.";
  }

  const inicio = parseDisplayDate(values.inicio);
  const fim = parseDisplayDate(values.fim);
  if (inicio === null) {
    errors.inicio = DATE_MESSAGE;
  }
  if (fim === null) {
    errors.fim = DATE_MESSAGE;
  } else if (inicio !== null && fim < inicio) {
    errors.fim = "O fim da vigência não pode ser antes do início.";
  }

  const aviso = parseWholeDays(values.avisoPrevioDias);
  if (aviso === null || aviso > MAX_NOTICE_DAYS) {
    errors.avisoPrevioDias = "Informe o aviso prévio em dias, de 0 a 3650.";
  } else if (
    fim !== null &&
    errors.fim === undefined &&
    deadlineBeforeYearOne(fim, aviso)
  ) {
    errors.fim = CONTRACT_SAVE_MESSAGES.FIM_INVALIDO;
  }

  const antecedencia = parseWholeDays(values.antecedenciaAvisoDias);
  if (antecedencia === null || antecedencia < MIN_LEAD_DAYS) {
    errors.antecedenciaAvisoDias = "A antecedência mínima é de 30 dias.";
  } else if (antecedencia > MAX_LEAD_DAYS) {
    errors.antecedenciaAvisoDias = "A antecedência máxima é de 3650 dias.";
  }

  if (
    values.prazoPagamentoDias.trim() !== "" &&
    parseWholeDays(values.prazoPagamentoDias) === null
  ) {
    errors.prazoPagamentoDias = "Informe o prazo em dias ou deixe em branco.";
  }
  if (
    values.volumeMinimo.trim() !== "" &&
    parseReais(values.volumeMinimo) === null
  ) {
    errors.volumeMinimo =
      "Informe o valor em reais, como 1.234,56, ou deixe em branco.";
  }

  return errors;
}

function required<T>(value: T | null): T {
  if (value === null) {
    throw new TypeError("Validate the contract form before sending it.");
  }
  return value;
}

// The POST /contratos body of a valid form. Empty optional fields are left
// out, and the notice deadline is never sent: the server computes it (RN-19).
export function newContractBody(
  values: ContractFormValues,
  source: { arquivo: string; documentoId?: string },
): CreateContract {
  const prazo = parseWholeDays(values.prazoPagamentoDias);
  const volume = parseReais(values.volumeMinimo);
  return {
    numero: values.numero.trim(),
    clienteId: required(values.cliente).id,
    inicio: required(parseDisplayDate(values.inicio)),
    fim: required(parseDisplayDate(values.fim)),
    avisoPrevioDias: required(parseWholeDays(values.avisoPrevioDias)),
    antecedenciaAvisoDias: required(
      parseWholeDays(values.antecedenciaAvisoDias),
    ),
    renovacaoAutomatica: values.renovacaoAutomatica,
    temAditivo: values.temAditivo,
    ...(prazo === null ? {} : { prazoPagamentoDias: prazo }),
    ...(volume === null ? {} : { volumeMinimoCentavos: volume }),
    arquivo: source.arquivo,
    ...(source.documentoId === undefined
      ? {}
      : { documentoId: source.documentoId }),
  };
}
