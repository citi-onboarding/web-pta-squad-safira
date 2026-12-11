import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { ApiContractError, ApiError } from "@/shared/lib/api/errors";
import {
  getProductCatalog,
  productCatalogQueryOptions,
} from "@/shared/lib/product-catalog";
import { server } from "@/shared/testing/msw/server";

import { getOrder } from "../api/get-order";
import { openOrderDraft } from "../api/open-order-draft";
import { saveOrderItems } from "../api/save-order-items";
import { orderQueryOptions } from "../queries/orders-query";
import {
  API_URL,
  CLIENTE_ID,
  ORDER_ID,
  cabo,
  createTestClient,
  line,
  order,
  problem,
  product,
  productPage,
  withExpiredContract,
} from "./order-test-data";

describe("getProductCatalog", () => {
  it("asks for the first page without a search term", async () => {
    let asked: URLSearchParams | undefined;
    server.use(
      http.get(`${API_URL}/produtos`, ({ request }) => {
        asked = new URL(request.url).searchParams;
        return HttpResponse.json(productPage());
      }),
    );

    const products = await getProductCatalog(createTestClient());

    expect(asked?.has("busca")).toBe(false);
    expect(asked?.get("pagina")).toBe("1");
    expect(products.map((item) => item.codigoErp)).toEqual(["P9001", "P9002"]);
  });

  it("refuses an answer outside the contract", async () => {
    server.use(
      http.get(`${API_URL}/produtos`, () =>
        HttpResponse.json({ itens: [{ id: "x" }] }),
      ),
    );

    await expect(getProductCatalog(createTestClient())).rejects.toBeInstanceOf(
      ApiContractError,
    );
  });

  // 21 active products in two pages of 20; `changedOn` lists the loads in
  // which page 2 disagrees with page 1, as during an ERP sync: by `change`,
  // a different total by default.
  type Page = {
    itens: ReturnType<typeof product>[];
    total: number;
    pagina: number;
    tamanhoPagina: number;
  };
  function serveTwoPages(
    changedOn: number[],
    change: (page: Page) => Page = (page) => ({ ...page, total: 22 }),
  ) {
    const all = Array.from({ length: 21 }, (_, index) => product(index));
    const asked: string[] = [];
    server.use(
      http.get(`${API_URL}/produtos`, ({ request }) => {
        const pagina = Number(new URL(request.url).searchParams.get("pagina"));
        asked.push(String(pagina));
        const load = asked.filter((page) => page === "1").length;
        const page: Page = {
          itens: pagina === 1 ? all.slice(0, 20) : all.slice(20),
          total: 21,
          pagina,
          tamanhoPagina: 20,
        };
        return HttpResponse.json(
          pagina === 2 && changedOn.includes(load) ? change(page) : page,
        );
      }),
    );
    return asked;
  }

  it("loads the catalog again once when it changes during the load", async () => {
    const asked = serveTwoPages([1]);

    const products = await getProductCatalog(createTestClient());

    expect(products).toHaveLength(21);
    expect(asked).toEqual(["1", "2", "1", "2"]);
  });

  it.each([
    ["a different page size", (page: Page) => ({ ...page, tamanhoPagina: 21 })],
    [
      "a product already on page 1, so the pages do not add up to the total",
      (page: Page) => ({ ...page, itens: [product(0)] }),
    ],
  ])(
    "loads the catalog again once when page 2 reports %s",
    async (_case, change) => {
      const asked = serveTwoPages([1], change);

      const products = await getProductCatalog(createTestClient());

      expect(products).toHaveLength(21);
      expect(asked).toEqual(["1", "2", "1", "2"]);
    },
  );

  it("fails instead of showing a partial catalog when it keeps changing", async () => {
    const asked = serveTwoPages([1, 2]);

    await expect(getProductCatalog(createTestClient())).rejects.toThrow(
      "The active product catalog changed while it was loading.",
    );
    expect(asked).toEqual(["1", "2", "1", "2"]);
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

  it("caches a single catalog for all terms with the customer list stale time", async () => {
    server.use(
      http.get(`${API_URL}/produtos`, () => HttpResponse.json(productPage())),
    );
    const options = productCatalogQueryOptions(createTestClient());

    expect(options.queryKey).toEqual(["orders", "products"]);
    expect(options.staleTime).toBe(60_000);
    await expect(options.queryFn?.({} as never)).resolves.toHaveLength(2);
  });
});

describe("order answers: expired contract", () => {
  it("reads cliente.contratoVencidoEm from the order", async () => {
    server.use(
      http.get(`${API_URL}/pedidos/${ORDER_ID}`, () =>
        HttpResponse.json(withExpiredContract()),
      ),
    );

    const answer = await getOrder(createTestClient(), ORDER_ID);

    expect(answer?.cliente).toHaveProperty("contratoVencidoEm", "2026-12-09");
  });
});
