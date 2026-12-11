import { ApiError } from "@/shared/lib/api/errors";

import {
  contractCreateProblemSchema,
  contractInvalidProblemSchema,
} from "../types/contracts";

// The server reports an end before the start on `fim`, and a notice
// deadline before the year 1 on `avisoPrevioDias`: both read as the end date.
const END_DATE_PATHS = new Set(["fim", "avisoPrevioDias"]);

export type ContractSaveProblem =
  | "CONTRATO_JA_CADASTRADO"
  | "CLIENTE_NAO_ENCONTRADO"
  | "DOCUMENTO_NAO_ENCONTRADO"
  | "DOCUMENTO_JA_CONFIRMADO"
  | "DOCUMENTO_INVALIDO"
  // A 400 about the end date: before the start, or a notice deadline before
  // the year 1.
  | "FIM_INVALIDO";

// What the screen tells the manager about a refused save, chosen by `codigo`
// (or the refused field of a 400); `null` for any other failure.
export function contractSaveProblem(
  error: unknown,
): ContractSaveProblem | null {
  if (!(error instanceof ApiError)) {
    return null;
  }
  if (error.status === 409 || error.status === 422) {
    const problem = contractCreateProblemSchema.safeParse(error.body);
    return problem.success ? problem.data.codigo : null;
  }
  if (error.status === 400) {
    const problem = contractInvalidProblemSchema.safeParse(error.body);
    const aboutEnd =
      problem.success &&
      problem.data.errors.some((item) => END_DATE_PATHS.has(item.path));
    return aboutEnd ? "FIM_INVALIDO" : null;
  }
  return null;
}
