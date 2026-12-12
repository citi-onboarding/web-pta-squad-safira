import { ApiError } from "@/shared/lib/api/errors";

import { triageProblemSchema } from "../types/triage";

function codigoOf(error: unknown): string | null {
  if (!(error instanceof ApiError)) {
    return null;
  }
  const problem = triageProblemSchema.safeParse(error.body);
  return problem.success ? problem.data.codigo : null;
}

export type UploadProblem = "IA_INDISPONIVEL" | "CLIENTE_NAO_ENCONTRADO";

export function uploadProblem(error: unknown): UploadProblem | null {
  const codigo = codigoOf(error);
  return codigo === "IA_INDISPONIVEL" || codigo === "CLIENTE_NAO_ENCONTRADO"
    ? codigo
    : null;
}

// A conflict means the triage changed elsewhere (confirmed, discarded or in
// error): the page reads it again.
export type ChooseProblem = "CLIENTE_NAO_ENCONTRADO" | "CONFLICT";

export function chooseProblem(error: unknown): ChooseProblem | null {
  if (error instanceof ApiError && error.status === 409) {
    return "CONFLICT";
  }
  return codigoOf(error) === "CLIENTE_NAO_ENCONTRADO"
    ? "CLIENTE_NAO_ENCONTRADO"
    : null;
}

export type ConfirmProblem =
  | "CLIENTE_BLOQUEADO"
  | "CLIENTE_INATIVO"
  | "DOCUMENTO_JA_CONFIRMADO"
  | "DOCUMENTO_RECUSADO";

const REFUSED_DOCUMENT = new Set([
  "DOCUMENTO_DE_OUTRO_CLIENTE",
  "DOCUMENTO_INVALIDO",
  "DOCUMENTO_NAO_ENCONTRADO",
]);

export function confirmProblem(error: unknown): ConfirmProblem | null {
  const codigo = codigoOf(error);
  if (
    codigo === "CLIENTE_BLOQUEADO" ||
    codigo === "CLIENTE_INATIVO" ||
    codigo === "DOCUMENTO_JA_CONFIRMADO"
  ) {
    return codigo;
  }
  return codigo !== null && REFUSED_DOCUMENT.has(codigo)
    ? "DOCUMENTO_RECUSADO"
    : null;
}

const BLOCKING_ALERTS = new Set([
  "CLIENTE_BLOQUEADO",
  "CLIENTE_INATIVO",
  // Saving the proposal's number again is refused (409).
  "CONTRATO_JA_CADASTRADO",
  "CONTRATO_VENCIDO",
  "PRODUTO_INATIVO",
  "TOTAL_ACIMA_DO_LIMITE",
]);

export function alertTone(categoria: string): "info" | "error" {
  return BLOCKING_ALERTS.has(categoria) ? "error" : "info";
}

export function isNotFound(error: unknown): boolean {
  return error instanceof ApiError && error.status === 404;
}

export function isFileNotKept(error: unknown): boolean {
  return codigoOf(error) === "ARQUIVO_NAO_GUARDADO";
}
