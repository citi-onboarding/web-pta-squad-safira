import { z } from "zod";

export const roleSchema = z.enum([
  "VENDEDOR",
  "GERENTE",
  "FINANCEIRO",
  "ADMINISTRADOR",
]);

export const sessionSchema = z.object({
  id: z.uuid(),
  nome: z.string(),
  papel: roleSchema,
});

export type Role = z.infer<typeof roleSchema>;
export type Session = z.infer<typeof sessionSchema>;
export type Credentials = { email: string; senha: string };
