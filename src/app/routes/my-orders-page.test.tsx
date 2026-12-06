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
import { delay, http, HttpResponse } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { beforeEach, describe, expect, it } from "vitest";

import { createAuthApiClient } from "@/features/auth/api/auth-api-client";
import { AuthApiClientProvider } from "@/features/auth/components/auth-api-client-provider";
import {
  ORDER_ID,
  listedOrder,
  orderListItem,
  orderListPage,
} from "@/features/orders/__tests__/order-test-data";
import type { OrderListPage } from "@/features/orders/types/orders";
import { env } from "@/shared/lib/env/env";
import { server } from "@/shared/testing/msw/server";

import { routes } from "../router";

const API = env.VITE_API_URL;

const SALESPERSON = {
  id: "3f1c2a4e-8b7d-4c6a-9e2f-1a2b3c4d5e6f",
  nome: "Patrícia Lins",
  papel: "VENDEDOR",
};

// The query of every GET /pedidos, as an object, in order.
let asked: Record<string, string>[] = [];

// Answers GET /pedidos with `answer`, given the query of the request.
function answerOrders(
  answer: (query: URLSearchParams) => OrderListPage | Response = () =>
    orderListPage(),
) {
  server.use(
    http.get(`${API}/pedidos`, ({ request }) => {
      const query = new URL(request.url).searchParams;
      asked.push(Object.fromEntries(query));
      const result = answer(query);
      return result instanceof Response ? result : HttpResponse.json(result);
    }),
  );
}

beforeEach(() => {
  asked = [];
});

function renderAt(
  path: string,
  {
    before = [] as string[],
    staleTime = 0,
    role = "VENDEDOR",
  }: {
    before?: string[];
    staleTime?: number;
    role?: "VENDEDOR" | "GERENTE" | "FINANCEIRO";
  } = {},
) {
  server.use(
    http.get(`${API}/auth/me`, () =>
      HttpResponse.json({ ...SALESPERSON, papel: role }),
    ),
  );
  const router = createMemoryRouter(routes, {
    initialEntries: [...before, path],
  });
  // No retries, so failures show at once. `staleTime` as the app uses it
  // (create-query-client.ts) when a test needs it.
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime } },
  });

  render(
    <QueryClientProvider client={queryClient}>
      <AuthApiClientProvider client={createAuthApiClient()}>
        <RouterProvider router={router} />
      </AuthApiClientProvider>
    </QueryClientProvider>,
  );

  return router;
}

function address(router: ReturnType<typeof renderAt>) {
  return `${router.state.location.pathname}${router.state.location.search}`;
}

// The table and the phone cards show the same orders; the table is enough.
async function findOrderLink(name: string) {
  return within(await screen.findByRole("table")).findByRole("link", { name });
}

function lastAsked() {
  return asked.at(-1);
}

function statusSelect() {
  return screen.getByRole("combobox", { name: "Filtrar por status" });
}

function clientField() {
  return screen.getByRole("searchbox", { name: "Filtrar por cliente" });
}

describe("my orders page", () => {
  it("shows the salesperson's orders with the title and the text of the card", async () => {
    answerOrders();
    renderAt("/pedidos");

    expect(
      await screen.findByRole("heading", { level: 1, name: "Meus pedidos" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Os pedidos dos seus clientes, do mais recente para o mais antigo.",
      ),
    ).toBeInTheDocument();
    expect(await findOrderLink("#12")).toBeInTheDocument();
    expect(lastAsked()).toEqual({});
  });

  it("ignores a pasted seller filter for a salesperson and never asks for sellers", async () => {
    let sellerRequests = 0;
    server.use(
      http.get(`${API}/pedidos/vendedores`, () => {
        sellerRequests += 1;
        return HttpResponse.json(null, { status: 403 });
      }),
    );
    answerOrders();
    renderAt("/pedidos?vendedor=V02&status=ENVIADO_AO_ERP");

    await findOrderLink("#12");
    expect(
      within(screen.getByRole("table")).queryByRole("columnheader", {
        name: "Vendedor",
      }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("Todos os vendedores")).not.toBeInTheDocument();
    expect(lastAsked()).toEqual({ status: "ENVIADO_AO_ERP" });
    expect(sellerRequests).toBe(0);
  });

  it.each(["GERENTE", "FINANCEIRO"] as const)(
    "shows all portfolios and filters by seller code for %s",
    async (role) => {
      const seller = { codigoVendedor: "V02", nome: "Tatiana Dias" };
      const unnamed = { codigoVendedor: "V03", nome: null };
      server.use(
        http.get(`${API}/pedidos/vendedores`, () =>
          HttpResponse.json([seller, unnamed]),
        ),
      );
      answerOrders((query) =>
        orderListPage(
          [orderListItem({ vendedor: seller })],
          90,
          Number(query.get("pagina") ?? 1),
        ),
      );
      const router = renderAt(
        "/pedidos?busca=constru&status=ENVIADO_AO_ERP&pagina=3",
        { role },
      );
      const user = userEvent.setup();

      expect(
        await screen.findByRole("heading", { level: 1, name: "Pedidos" }),
      ).toBeInTheDocument();
      expect(screen.getByText("Pedidos de todos os vendedores.")).toBeVisible();
      await findOrderLink("#12");
      const table = within(screen.getByRole("table"));
      const columns = table
        .getAllByRole("columnheader")
        .map((cell) => cell.textContent);
      const sellerColumn = columns.indexOf("Vendedor");
      expect(columns.slice(sellerColumn - 1, sellerColumn + 2)).toEqual([
        "Cliente",
        "Vendedor",
        "Data",
      ]);
      expect(table.getByText(seller.nome)).toBeVisible();
      await screen.findByRole("option", { name: seller.nome });
      const select = screen.getByRole("combobox", {
        name: "Filtrar por vendedor",
      });
      expect(select).toHaveDisplayValue("Todos os vendedores");
      expect(within(select).getByRole("option", { name: "V03" })).toHaveValue(
        "V03",
      );
      await user.selectOptions(select, seller.codigoVendedor);

      await waitFor(() => {
        expect(lastAsked()).toEqual({
          cliente: "constru",
          status: "ENVIADO_AO_ERP",
          vendedor: "V02",
        });
      });
      expect(address(router)).toBe(
        "/pedidos?busca=constru&status=ENVIADO_AO_ERP&vendedor=V02",
      );

      await user.click(
        within(
          await screen.findByRole("navigation", { name: "Paginação" }),
        ).getByRole("link", { name: "Próxima" }),
      );
      await waitFor(() => {
        expect(lastAsked()).toEqual({
          cliente: "constru",
          status: "ENVIADO_AO_ERP",
          vendedor: "V02",
          pagina: "2",
        });
      });
      expect(await screen.findByText("Página 2 de 4.")).toBeInTheDocument();

      await user.click(await findOrderLink("#12"));
      await user.click(await screen.findByRole("link", { name: /Voltar/ }));

      expect(await screen.findByText("Página 2 de 4.")).toBeInTheDocument();
      expect(await findOrderLink("#12")).toBeInTheDocument();
      expect(address(router)).toBe(
        "/pedidos?busca=constru&status=ENVIADO_AO_ERP&vendedor=V02&pagina=2",
      );
      expect(clientField()).toHaveValue("constru");
      expect(statusSelect()).toHaveDisplayValue("Enviado ao ERP");
      expect(
        screen.getByRole("combobox", { name: "Filtrar por vendedor" }),
      ).toHaveValue("V02");

      await user.selectOptions(
        screen.getByRole("combobox", { name: "Filtrar por vendedor" }),
        "",
      );
      await waitFor(() => {
        expect(lastAsked()).toEqual({
          cliente: "constru",
          status: "ENVIADO_AO_ERP",
        });
      });
    },
  );

  it("keeps and labels a seller from a shared link that is missing from the options", async () => {
    server.use(
      http.get(`${API}/pedidos/vendedores`, () =>
        HttpResponse.json([{ codigoVendedor: "V01", nome: "Patrícia Lins" }]),
      ),
    );
    answerOrders();
    const router = renderAt(
      "/pedidos?busca=constru&status=RASCUNHO&vendedor=V999",
      { role: "FINANCEIRO" },
    );
    const filter = await screen.findByRole("combobox", {
      name: "Filtrar por vendedor",
    });

    await within(filter).findByRole("option", { name: "Patrícia Lins" });
    expect(filter).toHaveDisplayValue("V999 (não consta nas opções)");
    expect(filter).toHaveValue("V999");
    expect(address(router)).toBe(
      "/pedidos?busca=constru&status=RASCUNHO&vendedor=V999",
    );
    await waitFor(() => {
      expect(lastAsked()).toEqual({
        cliente: "constru",
        status: "RASCUNHO",
        vendedor: "V999",
      });
    });

    await userEvent.setup().selectOptions(filter, "");
    await waitFor(() => {
      expect(lastAsked()).toEqual({ cliente: "constru", status: "RASCUNHO" });
    });
    expect(address(router)).toBe("/pedidos?busca=constru&status=RASCUNHO");
  });

  it("keeps the order list usable and retries unavailable seller options", async () => {
    let failing = true;
    server.use(
      http.get(`${API}/pedidos/vendedores`, () =>
        failing
          ? HttpResponse.json(null, { status: 500 })
          : HttpResponse.json([
              { codigoVendedor: "V02", nome: "Tatiana Dias" },
            ]),
      ),
    );
    answerOrders();
    renderAt("/pedidos", { role: "GERENTE" });

    expect(await findOrderLink("#12")).toBeVisible();
    expect(
      await screen.findByText("Não foi possível carregar os vendedores."),
    ).toBeVisible();

    failing = false;
    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "Recarregar vendedores" }));

    expect(
      await screen.findByRole("option", { name: "Tatiana Dias" }),
    ).toHaveValue("V02");
    expect(await findOrderLink("#12")).toBeVisible();
    expect(asked).toEqual([{}]);
  });

  it("shows Carregando pedidos… while the orders load", async () => {
    server.use(
      http.get(`${API}/pedidos`, async () => {
        await delay("infinite");
        return HttpResponse.json(orderListPage());
      }),
    );
    renderAt("/pedidos");

    expect(await screen.findByText("Carregando pedidos…")).toBeInTheDocument();
  });

  it("filters by client on the server and keeps the term in the address", async () => {
    answerOrders();
    const router = renderAt("/pedidos");
    const user = userEvent.setup();

    await user.type(
      await screen.findByRole("searchbox", { name: "Filtrar por cliente" }),
      "constru",
    );

    await waitFor(() => {
      expect(lastAsked()).toEqual({ cliente: "constru" });
    });
    expect(address(router)).toBe("/pedidos?busca=constru");
  });

  it("filters by status on the server and keeps it in the address", async () => {
    answerOrders();
    const router = renderAt("/pedidos");
    const user = userEvent.setup();

    await user.selectOptions(
      await screen.findByRole("combobox", { name: "Filtrar por status" }),
      "Erro de envio",
    );

    await waitFor(() => {
      expect(lastAsked()).toEqual({ status: "ERRO_DE_ENVIO" });
    });
    expect(address(router)).toBe("/pedidos?status=ERRO_DE_ENVIO");
  });

  it("sends both filters together", async () => {
    answerOrders();
    renderAt("/pedidos?status=ENVIADO_AO_ERP");
    const user = userEvent.setup();

    await user.type(
      await screen.findByRole("searchbox", { name: "Filtrar por cliente" }),
      "constru",
    );

    await waitFor(() => {
      expect(lastAsked()).toEqual({
        cliente: "constru",
        status: "ENVIADO_AO_ERP",
      });
    });
  });

  it("stops sending a filter that was cleared or left with spaces", async () => {
    answerOrders();
    const router = renderAt("/pedidos?busca=constru&status=RASCUNHO");
    const user = userEvent.setup();

    fireEvent.change(
      await screen.findByRole("searchbox", { name: "Filtrar por cliente" }),
      { target: { value: "   " } },
    );
    await user.selectOptions(statusSelect(), "Todos os status");

    await waitFor(
      () => {
        expect(lastAsked()).toEqual({});
      },
      { timeout: 3_000 },
    );
    expect(address(router)).toBe("/pedidos");
  });

  it("goes back to the first page with a new filter", async () => {
    answerOrders((query) =>
      orderListPage([orderListItem()], 90, Number(query.get("pagina") ?? 1)),
    );
    const router = renderAt("/pedidos?pagina=3");
    const user = userEvent.setup();

    await user.selectOptions(
      await screen.findByRole("combobox", { name: "Filtrar por status" }),
      "Rascunho",
    );

    await waitFor(() => {
      expect(lastAsked()).toEqual({ status: "RASCUNHO" });
    });
    expect(address(router)).toBe("/pedidos?status=RASCUNHO");
  });

  it("keeps the filters when the person comes back from an order", async () => {
    answerOrders();
    const router = renderAt("/pedidos?busca=constru&status=ENVIADO_AO_ERP");
    const user = userEvent.setup();

    await user.click(await findOrderLink("#12"));
    await waitFor(() => {
      expect(router.state.location.pathname).toBe(`/pedidos/${ORDER_ID}`);
    });
    await act(() => router.navigate(-1));

    expect(await findOrderLink("#12")).toBeInTheDocument();
    expect(clientField()).toHaveValue("constru");
    expect(statusSelect()).toHaveDisplayValue("Enviado ao ERP");
    expect(lastAsked()).toEqual({
      cliente: "constru",
      status: "ENVIADO_AO_ERP",
    });
  });

  it("asks again when the person comes back from sending an order", async () => {
    let sent = false;
    answerOrders(() =>
      orderListPage([
        orderListItem(sent ? {} : { status: "RASCUNHO", numeroErp: null }),
      ]),
    );
    const router = renderAt("/pedidos", { staleTime: 60_000 });
    const user = userEvent.setup();

    await user.click(await findOrderLink("#12"));
    await waitFor(() => {
      expect(router.state.location.pathname).toBe(`/pedidos/${ORDER_ID}`);
    });
    sent = true;
    await act(() => router.navigate(-1));

    expect(
      await within(await screen.findByRole("table")).findByText(
        "Enviado ao ERP",
      ),
    ).toBeInTheDocument();
    expect(asked).toHaveLength(2);
  });

  it("does not add a history entry for each term typed", async () => {
    answerOrders();
    const router = renderAt("/pedidos", { before: ["/clientes"] });
    const user = userEvent.setup();

    await user.type(
      await screen.findByRole("searchbox", { name: "Filtrar por cliente" }),
      "con",
    );
    await waitFor(() => {
      expect(address(router)).toBe("/pedidos?busca=con");
    });
    await user.type(clientField(), "stru");
    await waitFor(() => {
      expect(address(router)).toBe("/pedidos?busca=constru");
    });
    await act(() => router.navigate(-1));

    expect(router.state.location.pathname).toBe("/clientes");
  });

  it("keeps the page and asks nothing for the same term with a space at the end", async () => {
    answerOrders((query) =>
      orderListPage([orderListItem()], 90, Number(query.get("pagina") ?? 1)),
    );
    const router = renderAt("/pedidos?busca=constru&pagina=3");
    const user = userEvent.setup();

    await findOrderLink("#12");
    await user.type(clientField(), " ");
    await new Promise((resolve) => setTimeout(resolve, 400));

    expect(address(router)).toBe("/pedidos?busca=constru&pagina=3");
    expect(asked).toHaveLength(1);
  });

  it("reads an unknown status in the address as every status", async () => {
    answerOrders();
    renderAt("/pedidos?status=QUALQUER");

    await findOrderLink("#12");
    expect(statusSelect()).toHaveDisplayValue("Todos os status");
    expect(lastAsked()).toEqual({});
  });

  it("asks for the next page with Próxima and keeps it in the address", async () => {
    answerOrders((query) =>
      orderListPage([orderListItem()], 60, Number(query.get("pagina") ?? 1)),
    );
    const router = renderAt("/pedidos");
    const user = userEvent.setup();

    await user.click(
      within(
        await screen.findByRole("navigation", { name: "Paginação" }),
      ).getByRole("link", { name: "Próxima" }),
    );

    await waitFor(() => {
      expect(lastAsked()).toEqual({ pagina: "2" });
    });
    expect(address(router)).toBe("/pedidos?pagina=2");
  });

  it("moves the focus to the top of the new page", async () => {
    answerOrders((query) =>
      orderListPage([orderListItem()], 60, Number(query.get("pagina") ?? 1)),
    );
    renderAt("/pedidos");
    const user = userEvent.setup();

    await user.click(
      within(
        await screen.findByRole("navigation", { name: "Paginação" }),
      ).getByRole("link", { name: "Próxima" }),
    );

    await waitFor(() => {
      expect(screen.getByText("Página 2 de 3.")).toHaveFocus();
    });
  });

  it("shows the first page when there is no order and the address asks for another", async () => {
    answerOrders((query) =>
      orderListPage([], 0, Number(query.get("pagina") ?? 1)),
    );
    const router = renderAt("/pedidos?pagina=9");

    expect(await screen.findByText("Nenhum pedido ainda.")).toBeInTheDocument();
    expect(address(router)).toBe("/pedidos");
  });

  it("never asks for a page above the contract's limit", async () => {
    answerOrders((query) => {
      const pagina = Number(query.get("pagina") ?? 1);
      return pagina > 3
        ? orderListPage([], 60, pagina)
        : orderListPage([listedOrder(3)], 60, pagina);
    });
    const router = renderAt("/pedidos?pagina=99999999999999999999");

    expect(await findOrderLink("#3")).toBeInTheDocument();
    expect(address(router)).toBe("/pedidos?pagina=3");
    for (const query of asked) {
      expect(Number(query.pagina ?? 1)).toBeLessThanOrEqual(10_000);
    }
  });

  it("shows Carregando pedidos… while it asks again after a failure", async () => {
    let failing = true;
    server.use(
      http.get(`${API}/pedidos`, async () => {
        if (failing) {
          return HttpResponse.json(null, { status: 500 });
        }
        await delay("infinite");
        return HttpResponse.json(orderListPage());
      }),
    );
    renderAt("/pedidos");
    const user = userEvent.setup();

    await screen.findByText(
      "Não foi possível carregar os pedidos. Tente de novo.",
    );
    failing = false;
    await user.click(screen.getByRole("button", { name: "Tentar de novo" }));

    expect(await screen.findByText("Carregando pedidos…")).toBeInTheDocument();
    expect(
      screen.queryByText(
        "Não foi possível carregar os pedidos. Tente de novo.",
      ),
    ).not.toBeInTheDocument();
  });

  it("asks for the first page when the page in the address is not valid", async () => {
    answerOrders();
    renderAt("/pedidos?pagina=abc");

    await findOrderLink("#12");
    expect(lastAsked()).toEqual({});
  });

  it("shows the last page when the address asks for a page after it", async () => {
    answerOrders((query) => {
      const pagina = Number(query.get("pagina") ?? 1);
      return pagina > 3
        ? orderListPage([], 60, pagina)
        : orderListPage([listedOrder(3)], 60, pagina);
    });
    const router = renderAt("/pedidos?pagina=9");

    expect(await findOrderLink("#3")).toBeInTheDocument();
    expect(address(router)).toBe("/pedidos?pagina=3");
    expect(lastAsked()).toEqual({ pagina: "3" });
  });

  it("says no order matches the filters", async () => {
    answerOrders(() => orderListPage([], 0));
    renderAt("/pedidos?status=RECUSADO");

    expect(
      await screen.findByText("Nenhum pedido com esses filtros."),
    ).toBeInTheDocument();
  });

  it("says there is no order yet without filters", async () => {
    answerOrders(() => orderListPage([], 0));
    renderAt("/pedidos");

    expect(await screen.findByText("Nenhum pedido ainda.")).toBeInTheDocument();
  });

  it.each([500, 403])(
    "explains a failure (%i) and asks again with the same filters",
    async (status) => {
      let failing = true;
      answerOrders(() =>
        failing ? HttpResponse.json(null, { status }) : orderListPage(),
      );
      renderAt("/pedidos?status=RASCUNHO");
      const user = userEvent.setup();

      expect(
        await screen.findByText(
          "Não foi possível carregar os pedidos. Tente de novo.",
        ),
      ).toBeInTheDocument();
      failing = false;
      await user.click(screen.getByRole("button", { name: "Tentar de novo" }));

      expect(await findOrderLink("#12")).toBeInTheDocument();
      expect(lastAsked()).toEqual({ status: "RASCUNHO" });
    },
  );

  it("opens an order with the keyboard", async () => {
    answerOrders();
    const router = renderAt("/pedidos");
    const user = userEvent.setup();

    const link = await findOrderLink("#12");
    link.focus();
    await user.keyboard("{Enter}");

    await waitFor(() => {
      expect(router.state.location.pathname).toBe(`/pedidos/${ORDER_ID}`);
    });
  });
});
