import { http, HttpResponse } from "msw";
import { expect, it } from "vitest";

import { server } from "@/shared/testing/msw/server";

import { ordersQueryOptions } from "../queries/orders-query";
import type { OrderListFilters } from "../types/orders";
import { API_URL, createTestClient, orderListPage } from "./order-test-data";

const FILTERS: OrderListFilters = {
  busca: "constru",
  status: "RASCUNHO",
  pagina: 2,
};

it("keeps each filter and page in its own query", () => {
  const options = ordersQueryOptions(createTestClient(), FILTERS, "assigned");

  expect(options.queryKey).toEqual(["orders", "list", "assigned", FILTERS]);
});

it("keeps assigned and all-portfolio orders in separate caches", () => {
  const client = createTestClient();

  expect(ordersQueryOptions(client, FILTERS, "assigned").queryKey).not.toEqual(
    ordersQueryOptions(client, FILTERS, "all").queryKey,
  );
});

it("reads the page of the list", async () => {
  server.use(
    http.get(`${API_URL}/pedidos`, () => HttpResponse.json(orderListPage())),
  );
  const options = ordersQueryOptions(createTestClient(), FILTERS, "assigned");

  await expect(options.queryFn?.({} as never)).resolves.toEqual(
    orderListPage(),
  );
});
