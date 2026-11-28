import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { beforeEach, describe, expect, it } from "vitest";

import {
  customerPage,
  customerProfile,
  exemplo,
} from "@/features/customers/__tests__/customer-test-data";
import { env } from "@/shared/lib/env/env";
import { server } from "@/shared/testing/msw/server";

import { routes } from "../router";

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

const API = env.VITE_API_URL;
let searches: (string | null)[] = [];

beforeEach(() => {
  searches = [];
  server.use(
    http.get(`${API}/clientes`, ({ request }) => {
      const busca = new URL(request.url).searchParams.get("busca");
      searches.push(busca);
      return HttpResponse.json(
        busca === "não existe" ? customerPage([]) : customerPage(),
      );
    }),
    http.get(`${API}/clientes/${exemplo.id}`, () =>
      HttpResponse.json(customerProfile()),
    ),
  );
});

function renderAt(path: string, role: keyof typeof SESSIONS) {
  server.use(
    http.get(`${API}/auth/me`, () => HttpResponse.json(SESSIONS[role])),
  );
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  // No retries, so failures show at once.
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );

  return { router };
}

describe("client list page", () => {
  it("shows the salesperson's portfolio without a search", async () => {
    renderAt("/clientes", "VENDEDOR");

    expect(
      await screen.findByText("Mostrando só a sua carteira (2 clientes)."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 1, name: "Clientes" }),
    ).toBeInTheDocument();
    expect(searches).toEqual([null]);
  });

  it("searches while the person types and keeps the term in the address", async () => {
    const { router } = renderAt("/clientes", "VENDEDOR");
    const field = await screen.findByRole("searchbox", {
      name: "Buscar por nome, código ou CNPJ (com ou sem pontuação)",
    });

    await userEvent.setup().type(field, "exemplo");

    await waitFor(() => {
      expect(searches).toContain("exemplo");
    });
    expect(router.state.location.search).toBe("?busca=exemplo");
  });

  it("starts from the term in the address", async () => {
    renderAt("/clientes?busca=exemplo", "VENDEDOR");

    expect(
      await screen.findByRole("searchbox", {
        name: "Buscar por nome, código ou CNPJ (com ou sem pontuação)",
      }),
    ).toHaveValue("exemplo");
    await waitFor(() => {
      expect(searches).toEqual(["exemplo"]);
    });
  });

  it("says nothing was found", async () => {
    renderAt("/clientes?busca=n%C3%A3o%20existe", "VENDEDOR");

    expect(
      await screen.findByText("Nenhum cliente encontrado na sua busca."),
    ).toBeInTheDocument();
  });

  it("announces that it is loading", async () => {
    server.use(
      http.get(`${API}/clientes`, async () => {
        await new Promise(() => {});
        return HttpResponse.json(customerPage());
      }),
    );
    renderAt("/clientes", "VENDEDOR");

    // The layout has other status regions; look for the list's own message.
    expect(await screen.findByText("Carregando clientes…")).toHaveAttribute(
      "role",
      "status",
    );
  });

  it("shows a failure and tries again", async () => {
    let calls = 0;
    server.use(
      http.get(`${API}/clientes`, () => {
        calls += 1;
        return calls === 1
          ? HttpResponse.json({}, { status: 500 })
          : HttpResponse.json(customerPage());
      }),
    );
    renderAt("/clientes", "VENDEDOR");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Não foi possível carregar os clientes. Tente de novo.",
    );
    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "Tentar de novo" }));

    expect(
      await screen.findByText("Mostrando só a sua carteira (2 clientes)."),
    ).toBeInTheDocument();
  });

  it.each(["GERENTE", "FINANCEIRO"] as const)(
    "shows every portfolio with the salesperson to the %s",
    async (role) => {
      renderAt("/clientes", role);

      expect(
        await screen.findByText("Clientes de todas as carteiras."),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("columnheader", { name: "Vendedor" }),
      ).toBeInTheDocument();
    },
  );

  it("denies the client list to the administrator", async () => {
    renderAt("/clientes", "ADMINISTRADOR");

    expect(
      await screen.findByText("Você não tem acesso a esta página"),
    ).toBeInTheDocument();
    expect(searches).toEqual([]);
  });
});

describe("client profile page", () => {
  it("opens from the list and keeps the search when going back", async () => {
    renderAt("/clientes?busca=exemplo", "VENDEDOR");
    const user = userEvent.setup();

    // The list renders a table and, for the phone, cards with the same links.
    await user.click(
      within(await screen.findByRole("table")).getByRole("link", {
        name: "Construtora Exemplo Ltda",
      }),
    );
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Construtora Exemplo Ltda",
      }),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("link", { name: "Voltar para Clientes" }),
    );

    expect(
      await screen.findByRole("searchbox", {
        name: "Buscar por nome, código ou CNPJ (com ou sem pontuação)",
      }),
    ).toHaveValue("exemplo");
  });

  it("keeps Clientes highlighted in the menu on a profile", async () => {
    renderAt(`/clientes/${exemplo.id}`, "GERENTE");

    const menu = await screen.findByRole("navigation");
    expect(
      within(menu).getByRole("link", { name: "Clientes" }),
    ).toHaveAttribute("aria-current", "page");
  });

  it("says the client was not found, without telling whether it exists elsewhere", async () => {
    const otherPortfolio = "9e8d7c6b-5a4f-4e3d-8c2b-1a0f9e8d7c6b";
    server.use(
      http.get(`${API}/clientes/${otherPortfolio}`, () =>
        HttpResponse.json(
          { title: "Not Found", status: 404, detail: "Client not found." },
          { status: 404 },
        ),
      ),
    );
    renderAt(`/clientes/${otherPortfolio}`, "VENDEDOR");

    expect(
      await screen.findByText("Cliente não encontrado."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Voltar para Clientes" }),
    ).toBeInTheDocument();
    // The page keeps a title for screen readers, hidden on the screen.
    expect(
      screen.getByRole("heading", { level: 1, name: "Ficha do cliente" }),
    ).toHaveClass("sr-only");
  });

  it("shows a failure and tries again", async () => {
    let calls = 0;
    server.use(
      http.get(`${API}/clientes/${exemplo.id}`, () => {
        calls += 1;
        return calls === 1
          ? HttpResponse.json({}, { status: 500 })
          : HttpResponse.json(customerProfile());
      }),
    );
    renderAt(`/clientes/${exemplo.id}`, "VENDEDOR");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Não foi possível carregar o cliente. Tente de novo.",
    );
    expect(
      screen.getByRole("heading", { level: 1, name: "Ficha do cliente" }),
    ).toHaveClass("sr-only");
    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "Tentar de novo" }));

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Construtora Exemplo Ltda",
      }),
    ).toBeInTheDocument();
  });

  it("hides the order actions from finance", async () => {
    renderAt(`/clientes/${exemplo.id}`, "FINANCEIRO");

    await screen.findByRole("heading", {
      level: 1,
      name: "Construtora Exemplo Ltda",
    });
    expect(screen.queryByText("+ Novo pedido")).not.toBeInTheDocument();
  });

  it("takes the salesperson to the new order page of the client", async () => {
    renderAt(`/clientes/${exemplo.id}`, "VENDEDOR");

    await userEvent
      .setup()
      .click(await screen.findByRole("link", { name: "+ Novo pedido" }));

    expect(
      await screen.findByRole("heading", { level: 1, name: "Novo pedido" }),
    ).toBeInTheDocument();
  });

  it("takes the manager to the triage page of the client", async () => {
    renderAt(`/clientes/${exemplo.id}`, "GERENTE");

    await userEvent.setup().click(
      await screen.findByRole("link", {
        name: "Subir documento na triagem",
      }),
    );

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Triagem de documentos",
      }),
    ).toBeInTheDocument();
  });

  it("denies a client profile to the administrator", async () => {
    renderAt(`/clientes/${exemplo.id}`, "ADMINISTRADOR");

    expect(
      await screen.findByText("Você não tem acesso a esta página"),
    ).toBeInTheDocument();
  });
});

describe("ERP sync in the header", () => {
  it("shows the last synchronization on every signed-in page", async () => {
    server.use(
      http.get(`${API}/sync/status`, () =>
        HttpResponse.json({
          ultimaSincronizacaoOk: "2026-11-27T13:03:00.000Z",
          ultimoResultado: "SUCESSO",
        }),
      ),
    );
    renderAt("/pedidos", "VENDEDOR");

    const header = await screen.findByRole("banner");
    expect(
      await within(header).findByText(
        "Sincronizado com o ERP em 27/11/2026 10:03",
      ),
    ).toBeInTheDocument();
  });

  it("warns at the top of the content when the ERP is down", async () => {
    server.use(
      http.get(`${API}/sync/status`, () =>
        HttpResponse.json({
          ultimaSincronizacaoOk: "2026-11-27T13:03:00.000Z",
          ultimoResultado: "FALHA",
        }),
      ),
    );
    renderAt("/clientes", "VENDEDOR");

    expect(
      await screen.findByText(
        "O ERP está fora do ar. Você está vendo os dados sincronizados em 27/11/2026 10:03.",
      ),
    ).toBeInTheDocument();
  });

  it("keeps the page working when the status cannot be read", async () => {
    server.use(
      http.get(`${API}/sync/status`, () =>
        HttpResponse.json({}, { status: 500 }),
      ),
    );
    renderAt("/clientes", "VENDEDOR");

    expect(
      await screen.findByText("Mostrando só a sua carteira (2 clientes)."),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/Sincronizado com o ERP/),
    ).not.toBeInTheDocument();
  });
});
