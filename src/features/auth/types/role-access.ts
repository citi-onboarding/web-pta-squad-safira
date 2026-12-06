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
  // Prototype menus and PRD 4.2: manager and finance see every client.
  GERENTE: [
    { path: "/painel", label: "Painel do comercial" },
    { path: "/clientes", label: "Clientes" },
  ],
  FINANCEIRO: [
    { path: "/fila", label: "Fila do financeiro" },
    { path: "/clientes", label: "Clientes" },
  ],
  // Provisional: the squad manager has not confirmed the administrator's initial page.
  ADMINISTRADOR: [{ path: "/usuarios", label: "Usuários" }],
};

// Pages a role may open that are not menu entries: the new order, the order
// assembly screen, the order page (FRONT-05), and the triage, for the roles
// that create orders (PRD 4.2), reached from a client. The sales manager gets
// no /pedidos (FRONT-17).
const extraPathsByRole: Record<Role, readonly string[]> = {
  VENDEDOR: [
    "/pedidos/novo",
    "/pedidos/:id/editar",
    "/pedidos/:id",
    "/triagem",
  ],
  GERENTE: ["/pedidos/novo", "/pedidos/:id/editar", "/pedidos/:id", "/triagem"],
  FINANCEIRO: [],
  ADMINISTRADOR: [],
};

// The address itself or a page below it, such as /clientes/:id under
// /clientes. Matches like the router: letter case and a trailing slash are
// ignored, and /clientes-antigos is not below /clientes.
function isAtOrBelow(path: string, base: string): boolean {
  return (
    matchPath({ path: base, caseSensitive: false, end: false }, path) !== null
  );
}

function isAt(path: string, base: string): boolean {
  return matchPath({ path: base, caseSensitive: false }, path) !== null;
}

export function initialPathFor(role: Role): string {
  return menuByRole[role][0].path;
}

// The menu entry that contains the address, to highlight it on inner pages.
export function menuEntryFor(role: Role, path: string): MenuEntry | undefined {
  return menuByRole[role].find((entry) => isAtOrBelow(path, entry.path));
}

export function canOpen(role: Role, path: string): boolean {
  return (
    menuEntryFor(role, path) !== undefined ||
    extraPathsByRole[role].some((extra) => isAt(path, extra))
  );
}
