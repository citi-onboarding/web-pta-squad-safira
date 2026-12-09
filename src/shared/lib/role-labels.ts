// The portal roles in Portuguese, for the header and the users screen
// (FRONT-12). The keys are the `papel` codes of the API.
export const ROLE_LABELS = {
  VENDEDOR: "Vendedor",
  GERENTE: "Gerente comercial",
  FINANCEIRO: "Financeiro",
  ADMINISTRADOR: "Administrador",
} as const satisfies Record<string, string>;
