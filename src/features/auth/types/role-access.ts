import { matchPath, matchRoutes } from "react-router-dom";

import { CHURN_RISK_PATH } from "@/shared/lib/app-paths";

import type { Role } from "./session";

export type MenuEntry = {
  path: string;
  label: string;
};

// The first entry of each role is its initial page. "Clientes em risco"
// (FRONT-10) follows the prototype's place for the manager and the
// salesperson; finance gets it after "Clientes".
export const menuByRole: Record<Role, readonly MenuEntry[]> = {
  VENDEDOR: [
    { path: "/clientes", label: "Clientes" },
    { path: CHURN_RISK_PATH, label: "Clientes em risco" },
    { path: "/pedidos", label: "Meus pedidos" },
  ],
  // Prototype menus and PRD 4.2: manager and finance see every client.
  // The prototype's order: "Clientes em risco" (S3T05) and "Contratos e
  // avisos" (FRONT-09) right after "Painel do comercial".
  GERENTE: [
    { path: "/painel", label: "Painel do comercial" },
    { path: CHURN_RISK_PATH, label: "Clientes em risco" },
    { path: "/contratos", label: "Contratos e avisos" },
    { path: "/clientes", label: "Clientes" },
    { path: "/pedidos", label: "Pedidos" },
    { path: "/substituicoes", label: "Substituições" },
  ],
  // "Fila do financeiro" (/fila) returns with US-008 (docs/extra.md, E07);
  // until then no menu lists it, and the router sends /fila to the initial
  // page of the role.
  FINANCEIRO: [
    { path: "/clientes", label: "Clientes" },
    { path: CHURN_RISK_PATH, label: "Clientes em risco" },
    { path: "/pedidos", label: "Pedidos" },
    { path: "/painel", label: "Painel do comercial" },
  ],
  ADMINISTRADOR: [
    { path: "/usuarios", label: "Usuários" },
    { path: "/sync", label: "Sincronização com o ERP" },
  ],
};

const extraPathsByRole: Partial<Record<Role, readonly string[]>> = {
  // FRONT-08: the upload and a triage result.
  VENDEDOR: ["/triagem", "/triagem/:id"],
  GERENTE: ["/triagem", "/triagem/:id"],
};

const financeDeniedRoutes = [
  { path: "/pedidos/novo" },
  { path: "/pedidos/:id/editar" },
];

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
  if (role === "FINANCEIRO" && matchRoutes(financeDeniedRoutes, path)) {
    return false;
  }

  return (
    menuEntryFor(role, path) !== undefined ||
    (extraPathsByRole[role]?.some((extra) => isAt(path, extra)) ?? false)
  );
}
