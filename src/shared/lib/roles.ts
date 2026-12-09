import { z } from "zod";

// The portal roles, the `papel` codes of the API. The session and the users
// screen read the same list.
export const roleSchema = z.enum([
  "VENDEDOR",
  "GERENTE",
  "FINANCEIRO",
  "ADMINISTRADOR",
]);

export type Role = z.infer<typeof roleSchema>;

// The roles in Portuguese, for the header and the users screen (FRONT-12).
// A role without a label is a type error.
export const ROLE_LABELS: Record<Role, string> = {
  VENDEDOR: "Vendedor",
  GERENTE: "Gerente comercial",
  FINANCEIRO: "Financeiro",
  ADMINISTRADOR: "Administrador",
};
