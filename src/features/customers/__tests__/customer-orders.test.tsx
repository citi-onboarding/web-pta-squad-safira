import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { server } from "@/shared/testing/msw/server";

import { CustomerOrders } from "../components/customer-orders";
import type { CustomerOrderPage } from "../types/customer";
import {
  API_URL,
  createTestClient,
  customerOrder,
  customerOrderPage,
  exemplo,
} from "./customer-test-data";

// FRONT-06 (specs/customers: "Client orders in the portal"): the block
// "Pedidos deste cliente no portal" of the client profile.

function serveOrders(...answers: (CustomerOrderPage | Response)[]) {
  const asked: Record<string, string>[] = [];
  server.use(
    http.get(`${API_URL}/pedidos`, ({ request }) => {
      asked.push(Object.fromEntries(new URL(request.url).searchParams));
      const answer = answers[Math.min(asked.length - 1, answers.length - 1)];
      return answer instanceof Response ? answer : HttpResponse.json(answer);
    }),
  );
  return asked;
}

function renderOrders(ultimoPedidoEm: string | null = null, linkOrders = true) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <CustomerOrders
          client={createTestClient()}
          customerId={exemplo.id}
          ultimoPedidoEm={ultimoPedidoEm}
          linkOrders={linkOrders}
        />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return { user: userEvent.setup() };
}

function block() {
  return screen.getByRole("region", {
    name: "Pedidos deste cliente no portal",
  });
}

describe("client orders in the profile", () => {
  it("asks the API only for this client's orders", async () => {
    const asked = serveOrders(customerOrderPage([customerOrder(12)]));
    renderOrders();

    expect(await screen.findByRole("link", { name: "#12" })).toBeVisible();
    expect(asked).toEqual([{ clienteId: exemplo.id }]);
  });

  it("lists each order with its link, date, status chip, and total", async () => {
    const fifteen = customerOrder(15, {
      criadoEm: "2026-12-03T13:00:00.000Z",
      status: "ERRO_DE_ENVIO",
      totalCentavos: 57_980,
    });
    const twelve = customerOrder(12);
    serveOrders(customerOrderPage([fifteen, twelve]));
    renderOrders();

    expect(await screen.findByRole("link", { name: "#15" })).toHaveAttribute(
      "href",
      `/pedidos/${fifteen.id}`,
    );
    expect(screen.getByRole("link", { name: "#12" })).toHaveAttribute(
      "href",
      `/pedidos/${twelve.id}`,
    );
    const [first, second] = within(block()).getAllByRole("listitem");
    if (first === undefined || second === undefined) {
      throw new Error("The block lists fewer than two orders.");
    }
    for (const text of ["#15", "03/12/2026", "Erro de envio", "R$ 579,80"]) {
      expect(within(first).getByText(text)).toBeInTheDocument();
    }
    for (const text of [
      "#12",
      "02/12/2026",
      "Enviado ao ERP",
      "R$ 12.345,60",
    ]) {
      expect(within(second).getByText(text)).toBeInTheDocument();
    }
  });

  it("shows the five most recent and how many there are", async () => {
    const eight = [8, 7, 6, 5, 4, 3, 2, 1].map((numero) =>
      customerOrder(numero),
    );
    serveOrders(customerOrderPage(eight, 8));
    renderOrders();

    expect(
      await screen.findByText("Mostrando os 5 mais recentes de 8."),
    ).toBeInTheDocument();
    expect(
      within(block())
        .getAllByRole("link")
        .map((link) => link.textContent),
    ).toEqual(["#8", "#7", "#6", "#5", "#4"]);
  });

  it("does not count the orders when there are five or fewer", async () => {
    serveOrders(customerOrderPage([customerOrder(12)]));
    renderOrders();

    await screen.findByRole("link", { name: "#12" });
    expect(screen.queryByText(/Mostrando os/)).not.toBeInTheDocument();
  });

  it("says the client has no order in the portal yet", async () => {
    serveOrders(customerOrderPage([]));
    renderOrders();

    expect(
      await screen.findByText("Nenhum pedido no portal ainda."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Pedidos deste cliente no portal" }),
    ).toBeInTheDocument();
  });

  it("shows the day of the last order as the API sends it, in UTC", async () => {
    serveOrders(customerOrderPage([customerOrder(12)]));
    renderOrders("2026-11-20T00:00:00.000Z");

    expect(
      await screen.findByText("Última compra em 20/11/2026"),
    ).toBeInTheDocument();
    expect(screen.queryByText(/19\/11\/2026/)).not.toBeInTheDocument();
  });

  it("shows no last order date when the API has none", async () => {
    serveOrders(customerOrderPage([]));
    renderOrders(null);

    await screen.findByText("Nenhum pedido no portal ainda.");
    expect(screen.queryByText(/Última compra em/)).not.toBeInTheDocument();
  });

  it("says the orders are loading", () => {
    serveOrders(customerOrderPage([customerOrder(12)]));
    renderOrders();

    expect(screen.getByText("Carregando pedidos…")).toBeInTheDocument();
  });

  it("offers to try again when the orders fail to load", async () => {
    serveOrders(
      HttpResponse.json({}, { status: 500 }),
      customerOrderPage([customerOrder(12)]),
    );
    const { user } = renderOrders();

    expect(
      await screen.findByText(
        "Não foi possível carregar os pedidos. Tente de novo.",
      ),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Tentar de novo" }));

    expect(await screen.findByRole("link", { name: "#12" })).toBeVisible();
  });

  it("shows the numbers without links to a role that cannot open the order", async () => {
    serveOrders(customerOrderPage([customerOrder(12)]));
    renderOrders(null, false);

    expect(await screen.findByText("#12")).toBeInTheDocument();
    const [row] = within(block()).getAllByRole("listitem");
    if (row === undefined) {
      throw new Error("The block lists no order.");
    }
    expect(within(row).getByText("Enviado ao ERP")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "#12" })).not.toBeInTheDocument();
  });
});
