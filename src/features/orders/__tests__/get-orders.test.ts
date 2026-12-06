import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { ApiContractError, ApiError } from "@/shared/lib/api/errors";
import { server } from "@/shared/testing/msw/server";

import { getOrders } from "../api/get-orders";
import type { OrderListFilters } from "../types/orders";
import {
  API_URL,
  createTestClient,
  orderListItem,
  orderListPage,
} from "./order-test-data";

const NO_FILTER: OrderListFilters = { busca: "", status: null, pagina: 1 };

// Answers GET /pedidos with `page` and keeps the query of each request.
function answerWith(page: object = orderListPage()) {
  const asked: URLSearchParams[] = [];
  server.use(
    http.get(`${API_URL}/pedidos`, ({ request }) => {
      asked.push(new URL(request.url).searchParams);
      return HttpResponse.json(page);
    }),
  );
  return asked;
}

describe("getOrders", () => {
  it("asks for the first page with no query when there is no filter", async () => {
    const asked = answerWith();

    await getOrders(createTestClient(), NO_FILTER);

    expect([...asked[0].keys()]).toEqual([]);
  });

  it("sends the client term trimmed as cliente, the status, and the page", async () => {
    const asked = answerWith();

    await getOrders(createTestClient(), {
      busca: "  constru ",
      status: "ENVIADO_AO_ERP",
      pagina: 2,
    });

    expect(Object.fromEntries(asked[0])).toEqual({
      cliente: "constru",
      status: "ENVIADO_AO_ERP",
      pagina: "2",
    });
  });

  it("leaves out a term with only spaces", async () => {
    const asked = answerWith();

    await getOrders(createTestClient(), { ...NO_FILTER, busca: "   " });

    expect(asked[0].has("cliente")).toBe(false);
  });

  it("cuts the trimmed term to the contract's 100 characters", async () => {
    // The contract answers 400 to a `cliente` above 100 characters, and the
    // term can come from the address, where the field's limit does not apply.
    const asked = answerWith();

    await getOrders(createTestClient(), {
      ...NO_FILTER,
      busca: `  ${"a".repeat(100)}${"b".repeat(50)}  `,
    });

    expect(asked[0].get("cliente")).toBe("a".repeat(100));
  });

  it("never sends a parameter the contract does not list", async () => {
    const asked = answerWith();

    await getOrders(createTestClient(), {
      busca: "constru",
      status: "RASCUNHO",
      pagina: 3,
    });

    for (const key of asked[0].keys()) {
      expect(["cliente", "status", "pagina"]).toContain(key);
    }
  });

  it("returns the page the API answers", async () => {
    answerWith(orderListPage([orderListItem({ numeroErp: null })], 60, 2));

    const page = await getOrders(createTestClient(), NO_FILTER);

    expect(page).toEqual(
      orderListPage([orderListItem({ numeroErp: null })], 60, 2),
    );
  });

  it("refuses an answer outside the contract", async () => {
    answerWith({ itens: [{ id: "not-an-order" }], total: 1, pagina: 1 });

    await expect(
      getOrders(createTestClient(), NO_FILTER),
    ).rejects.toBeInstanceOf(ApiContractError);
  });

  it("passes a failure on", async () => {
    server.use(
      http.get(`${API_URL}/pedidos`, () =>
        HttpResponse.json(null, { status: 403 }),
      ),
    );

    await expect(
      getOrders(createTestClient(), NO_FILTER),
    ).rejects.toBeInstanceOf(ApiError);
  });
});
