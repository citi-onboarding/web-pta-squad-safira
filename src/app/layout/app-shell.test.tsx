import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createAuthApiClient } from "@/features/auth/api/auth-api-client";
import { AuthApiClientProvider } from "@/features/auth/components/auth-api-client-provider";
import { env } from "@/shared/lib/env/env";
import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { server } from "@/shared/testing/msw/server";
import {
  noticeContract,
  noticesList,
  waitingOrder,
} from "@/shared/testing/notices-test-data";

import { routes } from "../router";
import { AppShell } from "./app-shell";

type Session = { id: string; nome: string; papel: string };

const SESSIONS: Record<string, Session> = {
  VENDEDOR: {
    id: "3f1c2a4e-8b7d-4c6a-9e2f-1a2b3c4d5e6f",
    nome: "Patrícia Lins",
    papel: "VENDEDOR",
  },
  GERENTE: {
    id: "7a2b4c6d-1e3f-4a5b-8c7d-9e0f1a2b3c4d",
    nome: "Fernanda Cavalcanti",
    papel: "GERENTE",
  },
  FINANCEIRO: {
    id: "b1c2d3e4-f5a6-4b7c-8d9e-0f1a2b3c4d5e",
    nome: "Sérgio Barros",
    papel: "FINANCEIRO",
  },
  ADMINISTRADOR: {
    id: "c4d5e6f7-a8b9-4c0d-9e1f-2a3b4c5d6e7f",
    nome: "Lucas Moura",
    papel: "ADMINISTRADOR",
  },
};

let currentSession: Session | null = null;

beforeEach(() => {
  currentSession = null;
  document.documentElement.classList.remove("dark");
  server.use(
    http.get(`${env.VITE_API_URL}/auth/me`, () =>
      currentSession
        ? HttpResponse.json(currentSession)
        : HttpResponse.json(
            { message: "Authentication required." },
            { status: 401 },
          ),
    ),
  );
});

function renderAt(path: string, role: keyof typeof SESSIONS) {
  currentSession = SESSIONS[role];
  const router = createMemoryRouter(routes, { initialEntries: [path] });

  render(
    <QueryClientProvider client={createQueryClient()}>
      <AuthApiClientProvider client={createAuthApiClient()}>
        <RouterProvider router={router} />
      </AuthApiClientProvider>
    </QueryClientProvider>,
  );

  return { router };
}

describe("signed-in layout", () => {
  it.each([
    ["VENDEDOR", "/clientes", "Patrícia Lins", "Vendedor"],
    ["GERENTE", "/painel", "Fernanda Cavalcanti", "Gerente comercial"],
    ["FINANCEIRO", "/clientes", "Sérgio Barros", "Financeiro"],
    ["ADMINISTRADOR", "/usuarios", "Lucas Moura", "Administrador"],
  ] as const)(
    "shows the logo, the name and role and the theme switch in the header (%s)",
    async (role, path, name, roleLabel) => {
      renderAt(path, role);

      const header = await screen.findByRole("banner");
      expect(
        within(header).getByRole("img", { name: "DistriLux" }),
      ).toBeVisible();
      expect(within(header).getByText(name)).toBeVisible();
      expect(within(header).getByText(roleLabel)).toBeVisible();
      expect(
        within(header).getByRole("button", { name: "Ativar tema escuro" }),
      ).toBeInTheDocument();
    },
  );

  it("highlights the current page in the menu", async () => {
    renderAt("/pedidos", "VENDEDOR");

    const menu = await screen.findByRole("navigation");
    expect(
      within(menu).getByRole("link", { name: "Meus pedidos" }),
    ).toHaveAttribute("aria-current", "page");
    expect(
      within(menu).getByRole("link", { name: "Clientes" }),
    ).not.toHaveAttribute("aria-current");
  });

  it("offers the menu as a select for the phone, which goes to the chosen page", async () => {
    renderAt("/clientes", "VENDEDOR");

    const menu = await screen.findByRole("navigation");
    const select = within(menu).getByRole("combobox", { name: "Ir para" });
    expect(select).toHaveValue("/clientes");
    expect(
      within(select)
        .getAllByRole("option")
        .map((o) => o.textContent),
    ).toEqual(["Clientes", "Clientes em risco", "Meus pedidos"]);

    await userEvent.setup().selectOptions(select, "Meus pedidos");

    expect(
      await screen.findByRole("heading", { level: 1, name: "Meus pedidos" }),
    ).toBeInTheDocument();
  });

  it.each(["/pedidos/", "/PEDIDOS"])(
    "marks the same entry as the desktop menu in the phone select (%s)",
    async (path) => {
      renderAt(path, "VENDEDOR");

      const menu = await screen.findByRole("navigation");
      expect(
        within(menu).getByRole("combobox", { name: "Ir para" }),
      ).toHaveValue("/pedidos");
    },
  );

  it("lets the phone select leave a page that is not in the menu", async () => {
    renderAt("/clientes", "GERENTE");

    const menu = await screen.findByRole("navigation");
    const select = within(menu).getByRole("combobox", { name: "Ir para" });
    expect(select).not.toHaveValue("/painel");

    await userEvent.setup().selectOptions(select, "Painel do comercial");

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Painel do comercial",
      }),
    ).toBeInTheDocument();
  });

  it("goes back to the entry from a page under it in the phone select", async () => {
    currentSession = SESSIONS.VENDEDOR;
    const router = createMemoryRouter(
      [
        {
          element: <AppShell />,
          children: [
            { path: "/clientes", element: <h1>Clientes</h1> },
            { path: "/clientes/:code", element: <h1>Cliente C0102</h1> },
          ],
        },
      ],
      { initialEntries: ["/clientes/C0102"] },
    );
    render(
      <QueryClientProvider client={createQueryClient()}>
        <AuthApiClientProvider client={createAuthApiClient()}>
          <RouterProvider router={router} />
        </AuthApiClientProvider>
      </QueryClientProvider>,
    );

    const menu = await screen.findByRole("navigation");
    const select = within(menu).getByRole("combobox", { name: "Ir para" });
    expect(
      within(select).getByRole("option", { selected: true }),
    ).toHaveTextContent("Dentro de Clientes");

    await userEvent.setup().selectOptions(select, "Clientes");

    expect(
      await screen.findByRole("heading", { level: 1, name: "Clientes" }),
    ).toBeInTheDocument();
  });
});

// E03: the pending notices next to "Contratos e avisos".
describe("pending notices in the menu", () => {
  let noticesAsked = 0;

  function answerNotices(body: unknown) {
    noticesAsked = 0;
    server.use(
      http.get(`${env.VITE_API_URL}/avisos`, () => {
        noticesAsked += 1;
        return HttpResponse.json(body as Record<string, unknown>);
      }),
    );
  }

  it("shows the contracts and the orders together to the manager", async () => {
    answerNotices(noticesList());
    renderAt("/painel", "GERENTE");

    const menu = await screen.findByRole("navigation");
    const entry = await within(menu).findByRole("link", {
      name: "Contratos e avisos 3 avisos pendentes",
    });
    expect(entry).toHaveTextContent("3");
    expect(
      within(menu).getByRole("option", { name: "Contratos e avisos (3)" }),
    ).toBeInTheDocument();
  });

  it("uses the singular for one notice", async () => {
    answerNotices(noticesList([noticeContract()], []));
    renderAt("/painel", "GERENTE");

    expect(
      await within(await screen.findByRole("navigation")).findByRole("link", {
        name: "Contratos e avisos 1 aviso pendente",
      }),
    ).toBeVisible();
  });

  it("shows no number without pending notices", async () => {
    answerNotices(noticesList([], []));
    renderAt("/painel", "GERENTE");

    const menu = await screen.findByRole("navigation");
    await vi.waitFor(() => expect(noticesAsked).toBeGreaterThan(0));
    expect(
      within(menu).getByRole("link", { name: "Contratos e avisos" }),
    ).toBeVisible();
    expect(
      within(menu).getByRole("option", { name: "Contratos e avisos" }),
    ).toBeInTheDocument();
  });

  it.each([
    ["VENDEDOR", "/clientes"],
    ["FINANCEIRO", "/clientes"],
    ["ADMINISTRADOR", "/usuarios"],
  ] as const)("does not ask %s for the notices", async (role, path) => {
    answerNotices(noticesList([], [waitingOrder()]));
    renderAt(path, role);

    await screen.findByRole("navigation");
    await screen.findByRole("heading", { level: 1 });
    expect(noticesAsked).toBe(0);
  });
});

describe("menu always in view", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("keeps the header and the menu in place from tablet width up", async () => {
    renderAt("/clientes", "VENDEDOR");

    const header = await screen.findByRole("banner");
    const menu = screen.getByRole("navigation", { name: "Menu" });
    // jsdom has no layout, so the classes stand for the position; the
    // end-to-end test checks it in a real browser.
    expect(header).toHaveClass("md:sticky", "md:top-0");
    expect(menu).toHaveClass("sticky", "md:top-16");
    expect(screen.getByRole("button", { name: "Sair" })).toBeVisible();
  });

  it("keeps only the bar with the menu select and Sair in place on the phone", async () => {
    renderAt("/clientes", "VENDEDOR");

    const header = await screen.findByRole("banner");
    expect(header).not.toHaveClass("sticky");
    expect(screen.getByRole("navigation", { name: "Menu" })).toHaveClass(
      "sticky",
      "top-0",
    );
  });

  it("opens another page from its top", async () => {
    const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    renderAt("/clientes", "VENDEDOR");
    const menu = await screen.findByRole("navigation", { name: "Menu" });
    scrollTo.mockClear();

    await userEvent
      .setup()
      .click(within(menu).getByRole("link", { name: "Meus pedidos" }));

    expect(
      await screen.findByRole("heading", { level: 1, name: "Meus pedidos" }),
    ).toBeInTheDocument();
    expect(scrollTo).toHaveBeenCalledWith(0, 0);
  });
});
