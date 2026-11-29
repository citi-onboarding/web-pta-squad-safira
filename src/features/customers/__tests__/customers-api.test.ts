import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { ApiContractError, ApiError } from "@/shared/lib/api/errors";
import { server } from "@/shared/testing/msw/server";

import { getCustomer } from "../api/get-customer";
import { getCustomers } from "../api/get-customers";
import {
  customerQueryOptions,
  customersQueryOptions,
} from "../queries/customers-query";
import {
  API_URL,
  createTestClient,
  customerPage,
  customerProfile,
  exemplo,
} from "./customer-test-data";

describe("getCustomers", () => {
  it("asks for the first page with the term as typed and returns the page", async () => {
    let asked: URLSearchParams | undefined;
    server.use(
      http.get(`${API_URL}/clientes`, ({ request }) => {
        asked = new URL(request.url).searchParams;
        return HttpResponse.json(customerPage());
      }),
    );

    const page = await getCustomers(createTestClient(), {
      busca: "11.222.333/0001-81",
    });

    expect(asked?.get("busca")).toBe("11.222.333/0001-81");
    expect(asked?.get("pagina")).toBe("1");
    expect(page.itens.map((item) => item.codigoErp)).toEqual([
      "C9001",
      "C0044",
    ]);
  });

  it("asks for the whole portfolio without a term", async () => {
    let asked: URLSearchParams | undefined;
    server.use(
      http.get(`${API_URL}/clientes`, ({ request }) => {
        asked = new URL(request.url).searchParams;
        return HttpResponse.json(customerPage());
      }),
    );

    await getCustomers(createTestClient(), { busca: "" });

    expect(asked?.has("busca")).toBe(false);
  });

  it("rejects a page that does not follow the contract", async () => {
    server.use(
      http.get(`${API_URL}/clientes`, () =>
        HttpResponse.json({ itens: [{ id: "x" }], total: 1 }),
      ),
    );

    await expect(
      getCustomers(createTestClient(), { busca: "" }),
    ).rejects.toBeInstanceOf(ApiContractError);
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
  it("keys the list by the term", () => {
    expect(
      customersQueryOptions(createTestClient(), { busca: "exemplo" }).queryKey,
    ).toEqual(["customers", "list", { busca: "exemplo" }]);
  });

  it("keys the profile by the client id", () => {
    expect(
      customerQueryOptions(createTestClient(), exemplo.id).queryKey,
    ).toEqual(["customers", "detail", exemplo.id]);
  });
});
