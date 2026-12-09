import type { ErpSalesperson, User } from "../types/users";

// Shapes of the users routes in openapi.json of backend-pta-squad-safira
// (PR #57, commit 9a791c6; unchanged on develop at 9dc7962): `User`,
// `ErpSalesperson`, and `UserProblem`.
export const ADMIN_ID = "c4d5e6f7-a8b9-4c0d-9e1f-2a3b4c5d6e7f";
export const SELLER_ID = "3f1c2a4e-8b7d-4c6a-9e2f-1a2b3c4d5e6f";
export const MANAGER_ID = "7a2b4c6d-1e3f-4a5b-8c7d-9e0f1a2b3c4d";

export function user(overrides: Partial<User> = {}): User {
  return {
    id: SELLER_ID,
    nome: "Patrícia Lins",
    email: "patricia@distrilux.test",
    papel: "VENDEDOR",
    ativo: true,
    codigoVendedor: "Patrícia Lins",
    ...overrides,
  };
}

export const administrator = user({
  id: ADMIN_ID,
  nome: "Lucas Moura",
  email: "lucas@distrilux.test",
  papel: "ADMINISTRADOR",
  codigoVendedor: null,
});

export const inactiveManager = user({
  id: MANAGER_ID,
  nome: "Fernanda Cavalcanti",
  email: "fernanda@distrilux.test",
  papel: "GERENTE",
  ativo: false,
  codigoVendedor: null,
});

export const seller = user();

// Free, linked to an active salesperson, and linked to an inactive manager
// who left the Vendedor role and still holds the name.
export const erpSalespeople: ErpSalesperson[] = [
  { codigoVendedor: "Juliana Freitas", usuario: null },
  {
    codigoVendedor: "Patrícia Lins",
    usuario: {
      id: SELLER_ID,
      nome: "Patrícia Lins",
      ativo: true,
      papel: "VENDEDOR",
    },
  },
  {
    codigoVendedor: "Ricardo Alves",
    usuario: {
      id: "9d8c7b6a-5f4e-4d3c-8b2a-1f0e9d8c7b6a",
      nome: "Ricardo",
      ativo: false,
      papel: "GERENTE",
    },
  },
];

const PROBLEM_TYPES = {
  EMAIL_JA_CADASTRADO: [409, "email-already-registered"],
  VENDEDOR_JA_LIGADO: [409, "salesperson-already-linked"],
  ULTIMO_ADMINISTRADOR: [409, "last-administrator"],
  VENDEDOR_DESCONHECIDO: [422, "unknown-salesperson"],
  VENDEDOR_SEM_CODIGO: [400, "salesperson-code-required"],
} as const;

export type ProblemCode = keyof typeof PROBLEM_TYPES;

// A refused save as the server sends it. `detail` is for developers and
// never decides the message.
export function problem(codigo: ProblemCode, detail = "Refused.") {
  const [status, type] = PROBLEM_TYPES[codigo];
  return {
    status,
    body: {
      type: `https://distrilux.dev/problems/${type}`,
      status,
      title: "Conflict",
      detail,
      instance: "/users",
      requestId: "users-test-request",
      codigo,
    },
  };
}
