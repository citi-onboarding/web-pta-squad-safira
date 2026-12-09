import { ApiError } from "@/shared/lib/api/errors";

import { userProblemSchema } from "../types/users";
import type { UserErrorCode } from "../types/users";

// The `codigo` of a refused save, or null for any other failure. The text of
// the problem never decides the message.
export function userErrorCode(error: unknown): UserErrorCode | null {
  if (!(error instanceof ApiError)) {
    return null;
  }
  const problem = userProblemSchema.safeParse(error.body);
  return problem.success ? problem.data.codigo : null;
}
