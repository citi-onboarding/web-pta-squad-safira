import { ApiError } from "@/shared/lib/api/errors";

import {
  contractCreateProblemSchema,
  contractInvalidProblemSchema,
} from "../types/contracts";

export type ContractSaveProblem =
  | "CONTRATO_JA_CADASTRADO"
  | "CLIENTE_NAO_ENCONTRADO"
  | "DOCUMENTO_NAO_ENCONTRADO"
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
      problem.data.errors.some((item) => item.path === "fim");
    return aboutEnd ? "FIM_INVALIDO" : null;
  }
  return null;
}
