import { z } from "zod";

import { activeSubstitutionSchema } from "@/shared/lib/portfolio-coverage";
import { roleSchema } from "@/shared/lib/roles";

export const sessionSchema = z.object({
  id: z.uuid(),
  nome: z.string(),
  papel: roleSchema,
  // Only GET /auth/me sends it (S3T18, backend develop 4c309d0), not the
  // sign-in answer. Missing reads as "covers nobody".
  substituicoesEmVigor: z.array(activeSubstitutionSchema).default([]),
});

export type Role = z.infer<typeof roleSchema>;
export type Session = z.infer<typeof sessionSchema>;
export type Credentials = { email: string; senha: string };
