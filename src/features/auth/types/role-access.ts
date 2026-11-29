import { matchPath } from "react-router-dom";

import type { Role } from "./session";

export type MenuEntry = {
  path: string;
  label: string;
};

// The first entry of each role is its initial page.
export const menuByRole: Record<Role, readonly MenuEntry[]> = {
  VENDEDOR: [
    { path: "/clientes", label: "Clientes" },
    { path: "/pedidos", label: "Meus pedidos" },
  ],
  GERENTE: [{ path: "/painel", label: "Painel do comercial" }],
  FINANCEIRO: [{ path: "/fila", label: "Fila do financeiro" }],
  // Provisional: the squad manager has not confirmed the administrator's initial page.
  ADMINISTRADOR: [{ path: "/usuarios", label: "Usuários" }],
};

export function initialPathFor(role: Role): string {
  return menuByRole[role][0].path;
}

export type PageAccess = {
  pattern: string;
  roles: readonly Role[];
};

// The roles that may open each page. A page needs a row here as well as its
// route; an address that matches no row is denied.
export const pageAccess: readonly PageAccess[] = [
  { pattern: "/clientes", roles: ["VENDEDOR"] },
  { pattern: "/pedidos", roles: ["VENDEDOR"] },
  { pattern: "/painel", roles: ["GERENTE"] },
  { pattern: "/fila", roles: ["FINANCEIRO"] },
  { pattern: "/usuarios", roles: ["ADMINISTRADOR"] },
];

// Matches like the router: letter case and a trailing slash are ignored.
export function canOpen(role: Role, path: string): boolean {
  return pageAccess.some(
    (page) =>
      page.roles.includes(role) &&
      matchPath({ path: page.pattern, caseSensitive: false }, path) !== null,
  );
}
