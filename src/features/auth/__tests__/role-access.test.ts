import { describe, expect, it } from "vitest";

import { canOpen, initialPathFor, menuByRole } from "../types/role-access";

describe("role access table", () => {
  it.each([
    [
      "VENDEDOR",
      [
        { path: "/clientes", label: "Clientes" },
        { path: "/pedidos", label: "Meus pedidos" },
      ],
    ],
    [
      "GERENTE",
      [
        { path: "/painel", label: "Painel do comercial" },
        { path: "/contratos", label: "Contratos e avisos" },
        { path: "/clientes", label: "Clientes" },
        { path: "/pedidos", label: "Pedidos" },
      ],
    ],
    [
      "FINANCEIRO",
      [
        { path: "/clientes", label: "Clientes" },
        { path: "/pedidos", label: "Pedidos" },
        { path: "/painel", label: "Painel do comercial" },
      ],
    ],
    [
      "ADMINISTRADOR",
      [
        { path: "/usuarios", label: "Usuários" },
        { path: "/sync", label: "Sincronização com o ERP" },
      ],
    ],
  ] as const)("lists only the menu entries of %s", (role, entries) => {
    expect(menuByRole[role]).toEqual(entries);
  });

  it.each([
    ["VENDEDOR", "/clientes"],
    ["GERENTE", "/painel"],
    ["FINANCEIRO", "/clientes"],
    ["ADMINISTRADOR", "/usuarios"],
  ] as const)("sends %s to %s as the initial page", (role, path) => {
    expect(initialPathFor(role)).toBe(path);
  });

  it.each([
    ["VENDEDOR", "/clientes", true],
    ["VENDEDOR", "/pedidos", true],
    ["VENDEDOR", "/usuarios", false],
    ["GERENTE", "/painel", true],
    ["GERENTE", "/fila", false],
    // The finance queue stays out of every menu until US-008 (E07).
    ["FINANCEIRO", "/fila", false],
    ["VENDEDOR", "/fila", false],
    ["ADMINISTRADOR", "/fila", false],
    // The ERP synchronization log, only for the administrator (FRONT-11).
    ["ADMINISTRADOR", "/sync", true],
    ["ADMINISTRADOR", "/SYNC/", true],
    ["VENDEDOR", "/sync", false],
    ["GERENTE", "/sync", false],
    ["FINANCEIRO", "/sync", false],
    ["FINANCEIRO", "/clientes", true],
    ["FINANCEIRO", "/painel", true],
    ["ADMINISTRADOR", "/usuarios", true],
    ["ADMINISTRADOR", "/painel", false],
    ["VENDEDOR", "/clientes/", true],
    ["VENDEDOR", "/Clientes", true],
    ["VENDEDOR", "/USUARIOS/", false],
    ["VENDEDOR", "/desconhecida", false],
    // Pages below a menu entry, such as a client profile.
    ["VENDEDOR", "/clientes/0f8b3c2a-1d4e-4f5a-8b9c-0d1e2f3a4b5c", true],
    ["GERENTE", "/clientes/0f8b3c2a-1d4e-4f5a-8b9c-0d1e2f3a4b5c", true],
    ["FINANCEIRO", "/clientes/0f8b3c2a-1d4e-4f5a-8b9c-0d1e2f3a4b5c", true],
    ["ADMINISTRADOR", "/clientes", false],
    ["ADMINISTRADOR", "/clientes/0f8b3c2a-1d4e-4f5a-8b9c-0d1e2f3a4b5c", false],
    // A path that only starts with the same letters is not below the entry.
    ["VENDEDOR", "/clientes-antigos", false],
    // New order and triage, for the roles that create orders (PRD 4.2).
    ["VENDEDOR", "/pedidos/novo", true],
    ["GERENTE", "/pedidos/novo", true],
    ["FINANCEIRO", "/pedidos/novo", false],
    // The order assembly screen (FRONT-04), for the roles that create orders.
    ["VENDEDOR", "/pedidos/5c3d2e1f-0a9b-4c8d-8e7f-6a5b4c3d0012/editar", true],
    ["GERENTE", "/pedidos/5c3d2e1f-0a9b-4c8d-8e7f-6a5b4c3d0012/editar", true],
    [
      "FINANCEIRO",
      "/pedidos/5c3d2e1f-0a9b-4c8d-8e7f-6a5b4c3d0012/editar",
      false,
    ],
    [
      "ADMINISTRADOR",
      "/pedidos/5c3d2e1f-0a9b-4c8d-8e7f-6a5b4c3d0012/editar",
      false,
    ],
    ["GERENTE", "/pedidos", true],
    ["FINANCEIRO", "/pedidos", true],
    ["FINANCEIRO", "/pedidos/x", true],
    ["FINANCEIRO", "/PEDIDOS/NOVO/", false],
    ["FINANCEIRO", "/pedidos/%6eovo", false],
    ["FINANCEIRO", "/PEDIDOS/x/EDITAR/", false],
    ["FINANCEIRO", "/pedidos/x/%65ditar", false],
    // The order page, including read-only access for finance.
    ["VENDEDOR", "/pedidos/5c3d2e1f-0a9b-4c8d-8e7f-6a5b4c3d0012", true],
    ["GERENTE", "/pedidos/5c3d2e1f-0a9b-4c8d-8e7f-6a5b4c3d0012", true],
    ["FINANCEIRO", "/pedidos/5c3d2e1f-0a9b-4c8d-8e7f-6a5b4c3d0012", true],
    ["ADMINISTRADOR", "/pedidos/5c3d2e1f-0a9b-4c8d-8e7f-6a5b4c3d0012", false],
    ["VENDEDOR", "/triagem", true],
    ["GERENTE", "/triagem", true],
    ["FINANCEIRO", "/triagem", false],
    ["VENDEDOR", "/triagem/50000000-0000-4000-8000-000000000001", true],
    ["GERENTE", "/triagem/50000000-0000-4000-8000-000000000001", true],
    ["FINANCEIRO", "/triagem/50000000-0000-4000-8000-000000000001", false],
    ["ADMINISTRADOR", "/triagem/50000000-0000-4000-8000-000000000001", false],
    ["GERENTE", "/contratos", true],
    ["FINANCEIRO", "/contratos", false],
    ["VENDEDOR", "/contratos", false],
    ["ADMINISTRADOR", "/contratos", false],
  ] as const)("answers whether %s may open %s: %s", (role, path, allowed) => {
    expect(canOpen(role, path)).toBe(allowed);
  });
});
