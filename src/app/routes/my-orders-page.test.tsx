import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, waitFor, within } from "@testing-library/react";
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
  server.use(http.get(`${API}/auth/me`, () => HttpResponse.json(SALESPERSON)));
});

function renderAt(path: string) {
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

  it("has no salesperson column and no salesperson filter", async () => {
    answerOrders();
    renderAt("/pedidos");

    await findOrderLink("#12");
    expect(
      within(screen.getByRole("table")).queryByRole("columnheader", {
        name: "Vendedor",
      }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("Todos os vendedores")).not.toBeInTheDocument();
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
      expect(lastAsked()).toEqual({ busca: "constru" });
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
        busca: "constru",
        status: "ENVIADO_AO_ERP",
      });
    });
  });

  it("stops sending a filter that was cleared or left with spaces", async () => {
    answerOrders();
    const router = renderAt("/pedidos?busca=constru&status=RASCUNHO");
    const user = userEvent.setup();

    await user.clear(
      await screen.findByRole("searchbox", { name: "Filtrar por cliente" }),
    );
    await user.type(clientField(), "   ");
    await user.selectOptions(statusSelect(), "Todos os status");

    await waitFor(() => {
      expect(lastAsked()).toEqual({});
    });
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
      busca: "constru",
      status: "ENVIADO_AO_ERP",
    });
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
