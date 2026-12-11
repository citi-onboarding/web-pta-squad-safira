import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { ApiContractError, ApiError } from "@/shared/lib/api/errors";
import {
  clientPortfolioQueryOptions,
  getClientPortfolio,
  MAX_PORTFOLIO_PAGES,
  PortfolioChangedError,
  PortfolioTooLargeError,
} from "@/shared/lib/client-portfolio";
import { server } from "@/shared/testing/msw/server";

import { getCustomer } from "../api/get-customer";
import { getCustomerOrders } from "../api/get-customer-orders";
import { customerQueryOptions } from "../queries/customers-query";
import type { CustomerListItem } from "../types/customer";
import {
  acimaDoLimite,
  API_URL,
  createTestClient,
  customerOrder,
  customerOrderPage,
  customerProfile,
  exemplo,
} from "./customer-test-data";
import { portfolio } from "./portfolio-test-data";

// The API answers like BACK-05: pages of `size` clients, in the order given.
function answerPortfolio(
  customers: CustomerListItem[],
  asked: URLSearchParams[] = [],
  size = 60,
) {
  return http.get(`${API_URL}/clientes`, ({ request }) => {
    const params = new URL(request.url).searchParams;
    asked.push(params);
    const pagina = Number(params.get("pagina") ?? "1");
    return HttpResponse.json({
      itens: customers.slice((pagina - 1) * size, pagina * size),
      total: customers.length,
      pagina,
      tamanhoPagina: size,
    });
  });
}

describe("getClientPortfolio", () => {
  it("asks for one page when the portfolio fits in it", async () => {
    const asked: URLSearchParams[] = [];
    server.use(answerPortfolio([exemplo, acimaDoLimite], asked));

    const customers = await getClientPortfolio(createTestClient());

    expect(customers).toEqual([exemplo, acimaDoLimite]);
    expect(asked.map((params) => params.get("pagina"))).toEqual(["1"]);
  });

  it("joins every page of a portfolio larger than one page, without a term", async () => {
    const asked: URLSearchParams[] = [];
    server.use(answerPortfolio(portfolio, asked));

    const customers = await getClientPortfolio(createTestClient());

    expect(customers).toEqual(portfolio);
    expect(asked.map((params) => params.get("pagina")).sort()).toEqual([
      "1",
      "2",
      "3",
    ]);
    expect(asked.some((params) => params.has("busca"))).toBe(false);
  });

  it("keeps a client that moved between two pages only once", async () => {
    // A synchronization between the two requests moved C0002 to page 2.
    const [first, second, third] = portfolio;
    server.use(
      http.get(`${API_URL}/clientes`, ({ request }) => {
        const pagina = new URL(request.url).searchParams.get("pagina");
        return HttpResponse.json({
          itens: pagina === "1" ? [first, second] : [second, third],
          total: 3,
          pagina: Number(pagina),
          tamanhoPagina: 2,
        });
      }),
    );

    const customers = await getClientPortfolio(createTestClient());

    expect(customers.map((customer) => customer.codigoErp)).toEqual([
      first.codigoErp,
      second.codigoErp,
      third.codigoErp,
    ]);
  });

  it("loads again when a client went missing between two pages", async () => {
    // A synchronization removed a client after the first request: the pages
    // bring 2 clients for a total of 3. The next load adds up.
    const [first, second, third] = portfolio;
    let round = 0;
    server.use(
      http.get(`${API_URL}/clientes`, ({ request }) => {
        const pagina = new URL(request.url).searchParams.get("pagina");
        if (pagina === "1") {
          round += 1;
        }
        const pages =
          round === 1 ? [[first, second], []] : [[first, second], [third]];
        return HttpResponse.json({
          itens: pages[Number(pagina) - 1],
          total: 3,
          pagina: Number(pagina),
          tamanhoPagina: 2,
        });
      }),
    );

    const customers = await getClientPortfolio(createTestClient());

    expect(customers.map((customer) => customer.codigoErp)).toEqual([
      first.codigoErp,
      second.codigoErp,
      third.codigoErp,
    ]);
    expect(round).toBe(2);
  });

  it("fails when the pages never add up to the total", async () => {
    const [first, second] = portfolio;
    server.use(
      http.get(`${API_URL}/clientes`, ({ request }) => {
        const pagina = Number(new URL(request.url).searchParams.get("pagina"));
        return HttpResponse.json({
          itens: pagina === 1 ? [first, second] : [],
          total: 3,
          pagina,
          tamanhoPagina: 2,
        });
      }),
    );

    await expect(getClientPortfolio(createTestClient())).rejects.toBeInstanceOf(
      PortfolioChangedError,
    );
  });

  it("fails the whole load when one page fails", async () => {
    server.use(
      http.get(`${API_URL}/clientes`, ({ request }) => {
        const pagina = Number(new URL(request.url).searchParams.get("pagina"));
        return pagina === 1
          ? HttpResponse.json({
              itens: portfolio.slice(0, 60),
              total: 122,
              pagina: 1,
              tamanhoPagina: 60,
            })
          : HttpResponse.json({}, { status: 500 });
      }),
    );

    await expect(getClientPortfolio(createTestClient())).rejects.toBeInstanceOf(
      ApiError,
    );
  });

  it("refuses a portfolio too large to search in the browser, after one request", async () => {
    const asked: URLSearchParams[] = [];
    server.use(
      http.get(`${API_URL}/clientes`, ({ request }) => {
        asked.push(new URL(request.url).searchParams);
        return HttpResponse.json({
          itens: portfolio.slice(0, 60),
          total: 60 * MAX_PORTFOLIO_PAGES + 1,
          pagina: 1,
          tamanhoPagina: 60,
        });
      }),
    );

    await expect(getClientPortfolio(createTestClient())).rejects.toBeInstanceOf(
      PortfolioTooLargeError,
    );
    expect(asked).toHaveLength(1);
  });

  it("rejects a page that does not follow the contract", async () => {
    server.use(
      http.get(`${API_URL}/clientes`, () =>
        HttpResponse.json({ itens: [{ id: "x" }], total: 1 }),
      ),
    );

    await expect(getClientPortfolio(createTestClient())).rejects.toBeInstanceOf(
      ApiContractError,
    );
  });
});

describe("getCustomer", () => {
  it("returns the profile of a client", async () => {
    server.use(
      http.get(`${API_URL}/clientes/${exemplo.id}`, () =>
        HttpResponse.json(customerProfile()),
      ),
    );

    const profile = await getCustomer(createTestClient(), exemplo.id);

    expect(profile?.credito.limiteDisponivelCentavos).toBe(1_200_000);
  });

  it("returns null when the API does not find the client in the portfolio", async () => {
    server.use(
      http.get(`${API_URL}/clientes/${exemplo.id}`, () =>
        HttpResponse.json(
          { title: "Not Found", status: 404, detail: "Client not found." },
          { status: 404 },
        ),
      ),
    );

    await expect(getCustomer(createTestClient(), exemplo.id)).resolves.toBe(
      null,
    );
  });

  it("returns null when the address does not hold a valid client id", async () => {
    server.use(
      http.get(`${API_URL}/clientes/abc`, () =>
        HttpResponse.json(
          { title: "Bad Request", status: 400, detail: "Invalid id." },
          { status: 400 },
        ),
      ),
    );

    await expect(getCustomer(createTestClient(), "abc")).resolves.toBe(null);
  });

  it("lets other failures through", async () => {
    server.use(
      http.get(`${API_URL}/clientes/${exemplo.id}`, () =>
        HttpResponse.json({}, { status: 500 }),
      ),
    );

    await expect(
      getCustomer(createTestClient(), exemplo.id),
    ).rejects.toBeInstanceOf(ApiError);
  });
});

describe("customer query options", () => {
  it("keys the whole portfolio once, whatever the term or the page", () => {
    expect(clientPortfolioQueryOptions(createTestClient()).queryKey).toEqual([
      "customers",
      "portfolio",
    ]);
  });

  it("keys the profile by the client id", () => {
    expect(
      customerQueryOptions(createTestClient(), exemplo.id).queryKey,
    ).toEqual(["customers", "detail", exemplo.id]);
  });
});

// FRONT-06: GET /pedidos?clienteId= (BACK-10, PR #41, commit e244b39).
describe("getCustomerOrders", () => {
  it("asks for the client's orders with clienteId only and reads the page", async () => {
    const asked: string[] = [];
    const page = customerOrderPage([customerOrder(12)], 7);
    server.use(
      http.get(`${API_URL}/pedidos`, ({ request }) => {
        asked.push(new URL(request.url).search);
        return HttpResponse.json(page);
      }),
    );

    await expect(
      getCustomerOrders(createTestClient(), exemplo.id),
    ).resolves.toEqual(page);
    expect(asked).toEqual([`?clienteId=${exemplo.id}`]);
  });

  it("treats a client outside the portfolio as a client without orders", async () => {
    server.use(
      http.get(`${API_URL}/pedidos`, () =>
        HttpResponse.json(customerOrderPage([])),
      ),
    );

    await expect(
      getCustomerOrders(createTestClient(), exemplo.id),
    ).resolves.toEqual(customerOrderPage([]));
  });

  it("rejects an answer outside the contract", async () => {
    server.use(
      http.get(`${API_URL}/pedidos`, () =>
        HttpResponse.json({ itens: [{ numero: "12" }] }),
      ),
    );

    await expect(
      getCustomerOrders(createTestClient(), exemplo.id),
    ).rejects.toBeInstanceOf(ApiContractError);
  });
});

describe("getCustomer: expired contract", () => {
  it.each([["2026-12-09"], [null]])(
    "reads contratoVencidoEm %s from the profile",
    async (contratoVencidoEm) => {
      server.use(
        http.get(`${API_URL}/clientes/${exemplo.id}`, () =>
          HttpResponse.json({ ...customerProfile(), contratoVencidoEm }),
        ),
      );

      await expect(
        getCustomer(createTestClient(), exemplo.id),
      ).resolves.toMatchObject({ contratoVencidoEm });
    },
  );

  it("refuses a date that is not a calendar date", async () => {
    server.use(
      http.get(`${API_URL}/clientes/${exemplo.id}`, () =>
        HttpResponse.json({
          ...customerProfile(),
          contratoVencidoEm: "09/12/2026",
        }),
      ),
    );

    await expect(
      getCustomer(createTestClient(), exemplo.id),
    ).rejects.toBeInstanceOf(ApiContractError);
  });
});
