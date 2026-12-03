import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { ApiContractError, ApiError } from "@/shared/lib/api/errors";
import { server } from "@/shared/testing/msw/server";

import { getOrder } from "../api/get-order";
import { openOrderDraft } from "../api/open-order-draft";
import { saveOrderItems } from "../api/save-order-items";
import { searchProducts } from "../api/search-products";
import {
  orderQueryOptions,
  productSearchQueryOptions,
} from "../queries/orders-query";
import {
  API_URL,
  CLIENTE_ID,
  ORDER_ID,
  cabo,
  createTestClient,
  line,
  order,
  problem,
  productPage,
} from "./order-test-data";

describe("searchProducts", () => {
  it("asks for the first page with the term as typed", async () => {
    let asked: URLSearchParams | undefined;
    server.use(
      http.get(`${API_URL}/produtos`, ({ request }) => {
        asked = new URL(request.url).searchParams;
        return HttpResponse.json(productPage());
      }),
    );

    const page = await searchProducts(createTestClient(), "cabo flex");

    expect(asked?.get("busca")).toBe("cabo flex");
    expect(asked?.get("pagina")).toBe("1");
    expect(page.itens.map((item) => item.codigoErp)).toEqual([
      "P9001",
      "P9002",
    ]);
  });

  it("refuses an answer outside the contract", async () => {
    server.use(
      http.get(`${API_URL}/produtos`, () =>
        HttpResponse.json({ itens: [{ id: "x" }] }),
      ),
    );

    await expect(
      searchProducts(createTestClient(), "cabo"),
    ).rejects.toBeInstanceOf(ApiContractError);
  });
});

describe("openOrderDraft", () => {
  it("posts the client and returns the order", async () => {
    let body: unknown;
    server.use(
      http.post(`${API_URL}/pedidos`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(order(), { status: 201 });
      }),
    );

    const opened = await openOrderDraft(createTestClient(), CLIENTE_ID);

    expect(body).toEqual({ clienteId: CLIENTE_ID });
    expect(opened.numero).toBe(12);
  });

  it("returns an order blocked by credit as the API reuses it", async () => {
    server.use(
      http.post(`${API_URL}/pedidos`, () =>
        HttpResponse.json(order({ status: "BLOQUEADO_POR_CREDITO" })),
      ),
    );

    await expect(
      openOrderDraft(createTestClient(), CLIENTE_ID),
    ).resolves.toMatchObject({ status: "BLOQUEADO_POR_CREDITO" });
  });

  it("keeps the problem of a refused client", async () => {
    server.use(
      http.post(`${API_URL}/pedidos`, () =>
        HttpResponse.json(problem(422, "CLIENTE_BLOQUEADO"), { status: 422 }),
      ),
    );

    const error: unknown = await openOrderDraft(
      createTestClient(),
      CLIENTE_ID,
    ).catch((reason: unknown) => reason);

    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).body).toMatchObject({
      codigo: "CLIENTE_BLOQUEADO",
    });
  });
});

describe("getOrder", () => {
  it("reads the order", async () => {
    server.use(
      http.get(`${API_URL}/pedidos/${ORDER_ID}`, () =>
        HttpResponse.json(order({ itens: [line(cabo, 2)] })),
      ),
    );

    await expect(getOrder(createTestClient(), ORDER_ID)).resolves.toMatchObject(
      { totalCentavos: 57_980 },
    );
  });

  it.each([404, 400])("answers null for %s", async (status) => {
    server.use(
      http.get(`${API_URL}/pedidos/${ORDER_ID}`, () =>
        HttpResponse.json({ status }, { status }),
      ),
    );

    await expect(getOrder(createTestClient(), ORDER_ID)).resolves.toBeNull();
  });

  it("throws other failures", async () => {
    server.use(
      http.get(`${API_URL}/pedidos/${ORDER_ID}`, () =>
        HttpResponse.json({}, { status: 500 }),
      ),
    );

    await expect(getOrder(createTestClient(), ORDER_ID)).rejects.toBeInstanceOf(
      ApiError,
    );
  });
});

describe("saveOrderItems", () => {
  it("puts the whole list and returns the saved order", async () => {
    let body: unknown;
    server.use(
      http.put(`${API_URL}/pedidos/${ORDER_ID}/itens`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(order({ itens: [line(cabo, 2)] }));
      }),
    );

    const saved = await saveOrderItems(createTestClient(), ORDER_ID, [
      { produtoId: cabo.id, quantidade: 2 },
    ]);

    expect(body).toEqual({ itens: [{ produtoId: cabo.id, quantidade: 2 }] });
    expect(saved.totalCentavos).toBe(57_980);
  });
});

describe("query options", () => {
  it("keys the order by id and reads it", async () => {
    server.use(
      http.get(`${API_URL}/pedidos/${ORDER_ID}`, () =>
        HttpResponse.json(order()),
      ),
    );
    const options = orderQueryOptions(createTestClient(), ORDER_ID);

    expect(options.queryKey).toEqual(["orders", "detail", ORDER_ID]);
    await expect(options.queryFn?.({} as never)).resolves.toMatchObject({
      id: ORDER_ID,
    });
  });

  it("keys the product search by term and skips an empty term", async () => {
    server.use(
      http.get(`${API_URL}/produtos`, () => HttpResponse.json(productPage())),
    );
    const options = productSearchQueryOptions(createTestClient(), "cabo");

    expect(options.queryKey).toEqual(["orders", "products", "cabo"]);
    expect(options.enabled).toBe(true);
    expect(productSearchQueryOptions(createTestClient(), "  ").enabled).toBe(
      false,
    );
    await expect(options.queryFn?.({} as never)).resolves.toMatchObject({
      total: 2,
    });
  });
});
