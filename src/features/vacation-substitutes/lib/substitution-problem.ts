import { ApiError } from "@/shared/lib/api/errors";

import {
  END_BEFORE_START,
  INVALID_SALESPERSON,
  OVERLAPPING,
  SAME_SALESPERSON,
  START_IN_THE_PAST,
} from "../types/substitution-messages";
import { substitutionProblemSchema } from "../types/substitutions";
import type {
  NewSubstitution,
  SubstitutionProblemCode,
} from "../types/substitutions";

export type SubstitutionErrors = Partial<Record<keyof NewSubstitution, string>>;

// The rule the server refused, or null for any other failure.
export function problemCode(error: unknown): SubstitutionProblemCode | null {
  if (!(error instanceof ApiError)) {
    return null;
  }
  const problem = substitutionProblemSchema.safeParse(error.body);
  return problem.success ? problem.data.codigo : null;
}

// Where each refusal of a new substitution shows. Null when no field explains
// it.
export function fieldErrorsFor(
  error: unknown,
  { inicio, fim }: NewSubstitution,
): SubstitutionErrors | null {
  switch (problemCode(error)) {
    // The API does not say which of the two is invalid.
    case "VENDEDOR_INVALIDO":
      return {
        vendedorId: INVALID_SALESPERSON,
        substitutoId: INVALID_SALESPERSON,
      };
    case "MESMO_VENDEDOR":
      return { substitutoId: SAME_SALESPERSON };
    // Dates as YYYY-MM-DD compare as text.
    case "PERIODO_INVALIDO":
      return fim < inicio
        ? { fim: END_BEFORE_START }
        : { inicio: START_IN_THE_PAST };
    case "SUBSTITUICAO_SOBREPOSTA":
      return { inicio: OVERLAPPING };
    default:
      return null;
  }
}
