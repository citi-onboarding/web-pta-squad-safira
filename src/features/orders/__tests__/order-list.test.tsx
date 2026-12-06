import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { apiTimestamp } from "@/shared/lib/datetime";

import { OrderList } from "../components/order-list";
import type { OrderListPage } from "../types/orders";
import {
  ORDER_ID,
  listedOrder,
  orderListItem,
  orderListPage,
} from "./order-test-data";

// The real `apiTimestamp`, watched, to check that API dates go through the
// shared reader, which cuts the fraction and calls `parseAbsolute` (AGENTS.md;
// tested in shared/lib/datetime.test.ts).
vi.mock("@/shared/lib/datetime", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/shared/lib/datetime")>();
  return { ...actual, apiTimestamp: vi.fn(actual.apiTimestamp) };
});

function renderList(
  page: OrderListPage = orderListPage(),
  { filtered = false, showSeller = false } = {},
) {
  return render(
    <MemoryRouter>
      <OrderList
        page={page}
        filtered={filtered}
        showSeller={showSeller}
        listAddress="/pedidos"
        hrefForPage={(pagina) => `/pedidos?pagina=${String(pagina)}`}
      />
    </MemoryRouter>,
  );
}

// The table and the phone cards show the same orders; the table is enough
// here, and the phone cards are checked in e2e/orders.spec.ts.
function table() {
  return screen.getByRole("table");
}

function headers() {
  return within(table())
    .getAllByRole("columnheader")
    .map((header) => header.textContent);
}

function rows() {
  // The first row holds the headers.
  return within(table()).getAllByRole("row").slice(1);
}

describe("OrderList", () => {
  it("shows the columns of the card, without the salesperson", () => {
    renderList();

    expect(headers()).toEqual([
      "Pedido",
      "Cliente",
      "Data",
      "Status",
      "Nº ERP",
      "Total",
    ]);
  });

  it("shows each order's number, client, date, status, ERP number, and total", () => {
    renderList();

    const row = within(rows()[0]);
    expect(row.getByRole("link", { name: "#12" })).toBeInTheDocument();
    expect(row.getByText("Construtora Exemplo Ltda")).toBeInTheDocument();
    expect(row.getByText("02/12/2026")).toBeInTheDocument();
    expect(row.getByText("Enviado ao ERP")).toBeInTheDocument();
    expect(row.getByText("P-1001")).toBeInTheDocument();
    expect(row.getByText("R$ 12.345,60")).toBeInTheDocument();
  });

  it("shows the date in Recife time", () => {
    // 23:30 of 02/12 in Recife is already 03/12 in UTC.
    renderList(
      orderListPage([orderListItem({ criadoEm: "2026-12-03T02:30:00.000Z" })]),
    );

    expect(within(rows()[0]).getByText("02/12/2026")).toBeInTheDocument();
  });

  it("shows the date of a creation time with more than milliseconds", () => {
    renderList(
      orderListPage([
        orderListItem({ criadoEm: "2026-12-02T17:10:00.123456Z" }),
      ]),
    );

    expect(within(rows()[0]).getByText("02/12/2026")).toBeInTheDocument();
  });

  it("reads the creation time with the shared apiTimestamp", () => {
    vi.mocked(apiTimestamp).mockClear();

    renderList(
      orderListPage([
        orderListItem({ criadoEm: "2026-12-02T17:10:00.123456Z" }),
      ]),
    );

    expect(apiTimestamp).toHaveBeenCalledWith("2026-12-02T17:10:00.123456Z");
  });

  it("shows a dash when the order has no ERP number", () => {
    renderList(orderListPage([orderListItem({ numeroErp: null })]));

    expect(within(rows()[0]).getByText("—")).toBeInTheDocument();
  });

  it("keeps the order the API returns", () => {
    renderList(orderListPage([listedOrder(15), listedOrder(12)]));

    expect(
      rows().map((row) => within(row).getAllByRole("link")[0].textContent),
    ).toEqual(["#15", "#12"]);
  });

  it("links each order to its page", () => {
    renderList();

    expect(
      within(rows()[0]).getByRole("link", { name: "#12" }),
    ).toHaveAttribute("href", `/pedidos/${ORDER_ID}`);
  });

  it("shows the salesperson column when asked, with the code when the name is missing", () => {
    renderList(
      orderListPage([
        listedOrder(15),
        listedOrder(12, {
          vendedor: { codigoVendedor: "PATRICIA", nome: null },
        }),
      ]),
      { showSeller: true },
    );

    expect(headers()).toEqual([
      "Pedido",
      "Cliente",
      "Vendedor",
      "Data",
      "Status",
      "Nº ERP",
      "Total",
    ]);
    expect(within(rows()[0]).getByText("Patrícia Lins")).toBeInTheDocument();
    expect(within(rows()[1]).getByText("PATRICIA")).toBeInTheDocument();
  });

  it("shows the pagination when there are more than 25 orders", () => {
    renderList(orderListPage([orderListItem()], 60, 1));

    expect(
      screen.getByRole("navigation", { name: "Paginação" }),
    ).toBeInTheDocument();
  });

  it("shows no pagination with 25 orders or fewer", () => {
    renderList(orderListPage([orderListItem()], 18, 1));

    expect(
      screen.queryByRole("navigation", { name: "Paginação" }),
    ).not.toBeInTheDocument();
  });

  it("says no order matches the filters", () => {
    renderList(orderListPage([], 0), { filtered: true });

    expect(
      screen.getByText("Nenhum pedido com esses filtros."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("says there is no order yet when no filter is in use", () => {
    renderList(orderListPage([], 0), { filtered: false });

    expect(screen.getByText("Nenhum pedido ainda.")).toBeInTheDocument();
  });
});
