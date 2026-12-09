import { z } from "zod";

// Copied from the users routes in openapi.json of backend-pta-squad-safira:
// BACK-01 (`GET /users`, `POST /users`, `PATCH /users/{id}`,
// `POST /users/{id}/redefinir-senha`) and BACK-14 (`GET /users/vendedores-erp`
// and the `codigo` of `UserProblem`), PR #57, commit 9a791c6; unchanged on
// develop at 9dc7962, after PR #57 and #59.
export const roleSchema = z.enum([
  "VENDEDOR",
  "GERENTE",
  "FINANCEIRO",
  "ADMINISTRADOR",
]);

export const userSchema = z.object({
  id: z.uuid(),
  nome: z.string(),
  email: z.string(),
  papel: roleSchema,
  ativo: z.boolean(),
  // The ERP salesperson name that defines the portfolio, or null.
  codigoVendedor: z.string().nullable(),
});

export const usersSchema = z.array(userSchema);

export const erpSalespersonSchema = z.object({
  codigoVendedor: z.string().min(1),
  // The user holding this name, whatever the role or situation.
  usuario: z
    .object({
      id: z.uuid(),
      nome: z.string(),
      ativo: z.boolean(),
      papel: roleSchema,
    })
    .nullable(),
});

export const erpSalespeopleSchema = z.array(erpSalespersonSchema);

export const userErrorCodeSchema = z.enum([
  "EMAIL_JA_CADASTRADO",
  "VENDEDOR_JA_LIGADO",
  "ULTIMO_ADMINISTRADOR",
  "VENDEDOR_DESCONHECIDO",
  "VENDEDOR_SEM_CODIGO",
]);

// Only `codigo` decides the message; the rest of the problem is for developers.
export const userProblemSchema = z.object({ codigo: userErrorCodeSchema });

export type Role = z.infer<typeof roleSchema>;
export type User = z.infer<typeof userSchema>;
export type ErpSalesperson = z.infer<typeof erpSalespersonSchema>;
export type UserErrorCode = z.infer<typeof userErrorCodeSchema>;

export type NewUser = {
  nome: string;
  email: string;
  senha: string;
  papel: Role;
  codigoVendedor?: string;
};

export type UserChanges = {
  nome?: string;
  papel?: Role;
  ativo?: boolean;
  codigoVendedor?: string | null;
};
