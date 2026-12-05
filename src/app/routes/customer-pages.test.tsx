import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { beforeEach, describe, expect, it } from "vitest";

import {
  customerOrder,
  customerOrderPage,
  customerPage,
  customerProfile,
  exemplo,
} from "@/features/customers/__tests__/customer-test-data";
import { portfolio } from "@/features/customers/__tests__/portfolio-test-data";
import { order } from "@/features/orders/__tests__/order-test-data";
import { createAuthApiClient } from "@/features/auth/api/auth-api-client";
import { AuthApiClientProvider } from "@/features/auth/components/auth-api-client-provider";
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
      <AuthApiClientProvider client={createAuthApiClient()}>
        <RouterProvider router={router} />
      </AuthApiClientProvider>
    </QueryClientProvider>,
  );

  return { router, queryClient };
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
      expect(router.state.location.search).toBe("?busca=exemplo");
    });
    // The router updates the address before React draws the filtered list.
    await waitFor(() => {
      expect(
        within(screen.getByRole("table")).queryByRole("link", {
          name: "Distribuidora Acima do Limite SA",
        }),
      ).not.toBeInTheDocument();
    });
    expect(
      within(screen.getByRole("table")).getByRole("link", {
        name: "Construtora Exemplo Ltda",
      }),
    ).toBeInTheDocument();
    // The portfolio was loaded once; the term never goes to the API.
    expect(searches).toEqual([null]);
  });

  it("starts from the term in the address", async () => {
    renderAt("/clientes?busca=exemplo", "VENDEDOR");

    expect(
      await screen.findByRole("searchbox", {
        name: "Buscar por nome, código ou CNPJ (com ou sem pontuação)",
      }),
    ).toHaveValue("exemplo");
    expect(
      await within(await screen.findByRole("table")).findByRole("link", {
        name: "Construtora Exemplo Ltda",
      }),
    ).toBeInTheDocument();
    expect(searches).toEqual([null]);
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

  it.each(["exemplo", "C9001", "11.222.333/0001-81", "11222333000181"])(
    "finds the client by name, code or CNPJ: %s",
    async (term) => {
      server.use(
        http.get(`${API}/clientes`, ({ request }) => {
          const busca = new URL(request.url).searchParams.get("busca");
          searches.push(busca);
          return HttpResponse.json(customerPage([exemplo]));
        }),
      );
      renderAt(`/clientes?busca=${encodeURIComponent(term)}`, "VENDEDOR");

      expect(
        await within(await screen.findByRole("table")).findByRole("link", {
          name: "Construtora Exemplo Ltda",
        }),
      ).toBeInTheDocument();
      // The search happens in the portal, on the portfolio it loaded.
      expect(searches).toEqual([null]);
    },
  );

  it("searches again without asking the API nor showing the loading state", async () => {
    renderAt("/clientes?busca=exemplo", "VENDEDOR");
    await screen.findByRole("table");
    const field = screen.getByRole("searchbox", {
      name: "Buscar por nome, código ou CNPJ (com ou sem pontuação)",
    });

    const user = userEvent.setup();
    await user.clear(field);
    await user.type(field, "acima do limite");

    expect(
      await within(await screen.findByRole("table")).findByRole("link", {
        name: "Distribuidora Acima do Limite SA",
      }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Carregando clientes…")).not.toBeInTheDocument();
    expect(searches).toEqual([null]);
  });

  it("empties the field when Clientes is chosen in the menu", async () => {
    renderAt("/clientes?busca=exemplo", "VENDEDOR");
    const field = await screen.findByRole("searchbox", {
      name: "Buscar por nome, código ou CNPJ (com ou sem pontuação)",
    });
    expect(field).toHaveValue("exemplo");

    const menu = screen.getByRole("navigation");
    await userEvent
      .setup()
      .click(within(menu).getByRole("link", { name: "Clientes" }));

    expect(
      await screen.findByRole("searchbox", {
        name: "Buscar por nome, código ou CNPJ (com ou sem pontuação)",
      }),
    ).toHaveValue("");
    expect(
      await within(await screen.findByRole("table")).findByRole("link", {
        name: "Distribuidora Acima do Limite SA",
      }),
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

describe("client list in pages", () => {
  const collator = new Intl.Collator("pt-BR", { sensitivity: "base" });
  const byName = [...portfolio].sort((a, b) =>
    collator.compare(a.razaoSocial, b.razaoSocial),
  );
  let pagesAsked: string[] = [];

  // Answers like BACK-05: pages of 60, in company name order.
  function servePortfolio(customers = byName, failSecondPageOnce = false) {
    let failed = false;
    server.use(
      http.get(`${API}/clientes`, ({ request }) => {
        const pagina = new URL(request.url).searchParams.get("pagina") ?? "1";
        pagesAsked.push(pagina);
        if (failSecondPageOnce && pagina === "2" && !failed) {
          failed = true;
          return HttpResponse.json({}, { status: 500 });
        }
        const page = Number(pagina);
        return HttpResponse.json({
          itens: customers.slice((page - 1) * 60, page * 60),
          total: customers.length,
          pagina: page,
          tamanhoPagina: 60,
        });
      }),
      http.get(`${API}/clientes/:id`, ({ params }) => {
        const customer = customers.find((item) => item.id === params.id);
        return customer
          ? HttpResponse.json(
              customerProfile({
                id: customer.id,
                codigoErp: customer.codigoErp,
                razaoSocial: customer.razaoSocial,
                cnpj: customer.cnpj,
              }),
            )
          : HttpResponse.json({}, { status: 404 });
      }),
    );
  }

  function rowNames() {
    return within(screen.getByRole("table"))
      .getAllByRole("link")
      .map((link) => link.textContent);
  }

  function pagination() {
    return screen.getByRole("navigation", { name: "Paginação" });
  }

  // Waits for the list to show the page, marked in the pagination.
  async function onPage(page: number) {
    expect(
      await within(
        await screen.findByRole(
          "navigation",
          { name: "Paginação" },
          { timeout: 3_000 },
        ),
      ).findByRole("link", { name: `Página ${String(page)}`, current: "page" }),
    ).toBeInTheDocument();
  }

  beforeEach(() => {
    pagesAsked = [];
  });

  it("loads every page of the portfolio once", async () => {
    servePortfolio();
    renderAt("/clientes", "GERENTE");

    await onPage(1);
    expect(
      within(pagination()).getByRole("link", { name: "Página 5" }),
    ).toBeInTheDocument();
    expect([...pagesAsked].sort()).toEqual(["1", "2", "3"]);
  });

  it("shows the first 25 clients in name order with the pages", async () => {
    servePortfolio();
    renderAt("/clientes", "GERENTE");

    await onPage(1);
    expect(rowNames()).toEqual(
      byName.slice(0, 25).map((customer) => customer.razaoSocial),
    );
    expect(
      within(pagination()).getByRole("link", { name: "Página 1" }),
    ).toHaveAttribute("aria-current", "page");
    expect(
      within(pagination()).getByRole("link", { name: "Página 5" }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Refine a busca/)).not.toBeInTheDocument();
  });

  it("goes to the next page, keeps it in the address and moves the focus to the top of the list", async () => {
    servePortfolio();
    const { router } = renderAt("/clientes", "GERENTE");
    await onPage(1);

    await userEvent
      .setup()
      .click(within(pagination()).getByRole("link", { name: "Próxima" }));

    await onPage(2);
    expect(router.state.location.search).toBe("?pagina=2");
    expect(rowNames()).toEqual(
      byName.slice(25, 50).map((customer) => customer.razaoSocial),
    );
    expect(
      screen.getByText("Clientes de todas as carteiras.", { exact: false }),
    ).toHaveFocus();
    expect([...pagesAsked].sort()).toEqual(["1", "2", "3"]);
  });

  it("shows the last page without a next one", async () => {
    servePortfolio();
    renderAt("/clientes?pagina=5", "GERENTE");

    await onPage(5);
    expect(rowNames()).toEqual(
      byName.slice(100).map((customer) => customer.razaoSocial),
    );
    expect(
      within(pagination()).queryByRole("link", { name: "Próxima" }),
    ).not.toBeInTheDocument();
  });

  it.each([
    ["0", 1],
    ["abc", 1],
    ["99", 5],
  ])("moves the page %s of the address into range", async (pagina, page) => {
    servePortfolio();
    renderAt(`/clientes?pagina=${pagina}`, "GERENTE");

    await onPage(page);
  });

  it("shows no pages when the portfolio fits one page", async () => {
    servePortfolio(byName.slice(0, 18));
    renderAt("/clientes", "VENDEDOR");

    expect(
      await screen.findByText("Mostrando só a sua carteira (18 clientes)."),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("navigation", { name: "Paginação" }),
    ).not.toBeInTheDocument();
  });

  it("goes back to the first page with a new term", async () => {
    servePortfolio();
    const { router } = renderAt("/clientes?pagina=3", "GERENTE");
    await onPage(3);

    fireEvent.change(
      screen.getByRole("searchbox", {
        name: "Buscar por nome, código ou CNPJ (com ou sem pontuação)",
      }),
      { target: { value: "constru" } },
    );

    await waitFor(() => {
      expect(router.state.location.search).toBe("?busca=constru");
    });
    await onPage(1);
  });

  it("finds a client typed with mistakes, without asking the API again", async () => {
    servePortfolio();
    renderAt("/clientes", "GERENTE");
    await onPage(1);

    fireEvent.change(
      screen.getByRole("searchbox", {
        name: "Buscar por nome, código ou CNPJ (com ou sem pontuação)",
      }),
      { target: { value: "comercal jacana" } },
    );

    await waitFor(
      () => {
        expect(rowNames()[0]).toBe("Comercial Jaçanã Ltda");
      },
      { timeout: 3_000 },
    );
    expect([...pagesAsked].sort()).toEqual(["1", "2", "3"]);
  });

  it("keeps the term and the page when coming back from a profile", async () => {
    servePortfolio();
    const { router } = renderAt("/clientes?busca=constru&pagina=2", "GERENTE");
    const user = userEvent.setup();
    await onPage(2);

    const name = rowNames()[0] ?? "";
    await user.click(
      within(screen.getByRole("table")).getByRole("link", { name }),
    );
    expect(
      await screen.findByRole("heading", { level: 1, name }),
    ).toBeInTheDocument();
    await user.click(
      screen.getByRole("link", { name: "Voltar para Clientes" }),
    );

    await onPage(2);
    expect(new URLSearchParams(router.state.location.search)).toEqual(
      new URLSearchParams({ busca: "constru", pagina: "2" }),
    );
    expect(
      screen.getByRole("searchbox", {
        name: "Buscar por nome, código ou CNPJ (com ou sem pontuação)",
      }),
    ).toHaveValue("constru");
  });

  it("shows no partial list when a page fails, and loads the whole portfolio again", async () => {
    servePortfolio(byName, true);
    renderAt("/clientes", "GERENTE");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Não foi possível carregar os clientes. Tente de novo.",
    );
    expect(screen.queryByRole("table")).not.toBeInTheDocument();

    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "Tentar de novo" }));

    await onPage(1);
    expect(
      within(pagination()).getByRole("link", { name: "Página 5" }),
    ).toBeInTheDocument();
  });
  it("keeps the field and the list together after the browser back button", async () => {
    servePortfolio();
    const { router } = renderAt("/clientes", "GERENTE");
    await onPage(1);
    const field = screen.getByRole("searchbox", {
      name: "Buscar por nome, código ou CNPJ (com ou sem pontuação)",
    });
    const user = userEvent.setup();

    fireEvent.change(field, { target: { value: "constru" } });
    await waitFor(
      () => {
        expect(router.state.location.search).toBe("?busca=constru");
      },
      { timeout: 3_000 },
    );
    await user.click(
      within(pagination()).getByRole("link", { name: "Próxima" }),
    );
    await onPage(2);
    const fieldOnPage2 = screen.getByRole("searchbox", {
      name: "Buscar por nome, código ou CNPJ (com ou sem pontuação)",
    });
    fireEvent.change(fieldOnPage2, { target: { value: "comercial" } });
    await waitFor(
      () => {
        expect(router.state.location.search).toBe("?busca=comercial");
      },
      { timeout: 3_000 },
    );

    await act(() => router.navigate(-1));

    expect(router.state.location.search).toBe("?busca=constru");
    await waitFor(() => {
      expect(
        screen.getByRole("searchbox", {
          name: "Buscar por nome, código ou CNPJ (com ou sem pontuação)",
        }),
      ).toHaveValue("constru");
    });
    await onPage(1);
    // The pause of the field must not bring "comercial" back.
    await new Promise((resolve) => setTimeout(resolve, 400));
    expect(router.state.location.search).toBe("?busca=constru");
  });

  it("keeps a term typed just before a page change", async () => {
    servePortfolio();
    const { router } = renderAt("/clientes", "GERENTE");
    await onPage(1);
    const next = within(pagination()).getByRole("link", { name: "Próxima" });

    fireEvent.change(
      screen.getByRole("searchbox", {
        name: "Buscar por nome, código ou CNPJ (com ou sem pontuação)",
      }),
      { target: { value: "serrano" } },
    );
    fireEvent.click(next);

    await waitFor(() => {
      expect(router.state.location.search).toBe("?busca=serrano");
    });
    expect(
      screen.getByRole("searchbox", {
        name: "Buscar por nome, código ou CNPJ (com ou sem pontuação)",
      }),
    ).toHaveValue("serrano");
  });

  it("keeps the list on the screen when a later reload fails", async () => {
    servePortfolio();
    const { queryClient } = renderAt("/clientes", "GERENTE");
    await onPage(1);
    server.use(
      http.get(`${API}/clientes`, () => HttpResponse.json({}, { status: 500 })),
    );

    await act(() =>
      queryClient.refetchQueries({ queryKey: ["customers", "portfolio"] }),
    );

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByRole("table")).toBeInTheDocument();
  });

  it("says when the portfolio is too large to search here, without a retry", async () => {
    server.use(
      http.get(`${API}/clientes`, () => {
        return HttpResponse.json({
          itens: byName.slice(0, 60),
          total: 3001,
          pagina: 1,
          tamanhoPagina: 60,
        });
      }),
    );
    renderAt("/clientes", "GERENTE");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "A carteira tem mais clientes do que o portal consegue buscar. Avise a equipe de TI.",
    );
    expect(
      screen.queryByRole("button", { name: "Tentar de novo" }),
    ).not.toBeInTheDocument();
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

  it("says the client was not found when the address holds no valid id", async () => {
    server.use(
      http.get(`${API}/clientes/abc`, () =>
        HttpResponse.json(
          { title: "Bad Request", status: 400, detail: "Invalid id." },
          { status: 400 },
        ),
      ),
    );
    renderAt("/clientes/abc", "VENDEDOR");

    expect(
      await screen.findByText("Cliente não encontrado."),
    ).toBeInTheDocument();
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

  it("opens the client's draft and lands on its order screen", async () => {
    // FRONT-04: the new order page opens the draft (POST /pedidos) and
    // replaces the address with the order screen.
    const draft = order();
    server.use(
      http.post(`${API}/pedidos`, () =>
        HttpResponse.json(draft, { status: 201 }),
      ),
      http.get(`${API}/pedidos/${draft.id}`, () => HttpResponse.json(draft)),
    );
    const { router } = renderAt(`/clientes/${exemplo.id}`, "VENDEDOR");

    await userEvent
      .setup()
      .click(await screen.findByRole("link", { name: "+ Novo pedido" }));

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Novo pedido · Construtora Exemplo Ltda",
      }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(`/pedidos/${draft.id}/editar`);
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

// FRONT-06: the client's orders in the profile (specs/customers: "Client
// orders in the portal").
describe("client orders in the profile page", () => {
  it("shows the client's orders and the day of the last one", async () => {
    const asked: string[] = [];
    server.use(
      http.get(`${API}/clientes/${exemplo.id}`, () =>
        HttpResponse.json(
          customerProfile({ ultimoPedidoEm: "2026-11-20T00:00:00.000Z" }),
        ),
      ),
      http.get(`${API}/pedidos`, ({ request }) => {
        asked.push(new URL(request.url).search);
        return HttpResponse.json(customerOrderPage([customerOrder(12)]));
      }),
    );
    renderAt(`/clientes/${exemplo.id}`, "VENDEDOR");

    expect(await screen.findByRole("link", { name: "#12" })).toBeVisible();
    expect(screen.getByText("Última compra em 20/11/2026")).toBeVisible();
    expect(asked).toEqual([`?clienteId=${exemplo.id}`]);
  });

  it("keeps the rest of the profile when the orders fail to load", async () => {
    server.use(
      http.get(`${API}/pedidos`, () => HttpResponse.json({}, { status: 500 })),
    );
    renderAt(`/clientes/${exemplo.id}`, "VENDEDOR");

    expect(
      await screen.findByText(
        "Não foi possível carregar os pedidos. Tente de novo.",
      ),
    ).toBeVisible();
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Construtora Exemplo Ltda",
      }),
    ).toBeVisible();
    expect(
      screen.getByRole("heading", { name: "Títulos vencidos" }),
    ).toBeVisible();
  });

  it("links finance to the read-only order page", async () => {
    server.use(
      http.get(`${API}/pedidos`, () =>
        HttpResponse.json(customerOrderPage([customerOrder(12)])),
      ),
    );
    renderAt(`/clientes/${exemplo.id}`, "FINANCEIRO");

    expect(await screen.findByRole("link", { name: "#12" })).toHaveAttribute(
      "href",
      `/pedidos/${customerOrder(12).id}`,
    );
  });
});
