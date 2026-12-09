import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { ApiContractError, ApiError } from "@/shared/lib/api/errors";
import { server } from "@/shared/testing/msw/server";

import { createUser } from "../api/create-user";
import { listErpSalespeople } from "../api/list-erp-salespeople";
import { listUsers } from "../api/list-users";
import { resetUserPassword } from "../api/reset-user-password";
import { updateUser } from "../api/update-user";
import { userErrorCode } from "../lib/user-error-code";
import {
  erpSalespeopleQueryOptions,
  usersQueryOptions,
} from "../queries/users-query";
import {
  administrator,
  erpSalespeople,
  problem,
  seller,
  SELLER_ID,
} from "./user-test-data";

const API_URL = "http://api.test";

function client() {
  return createApiClient({ baseUrl: API_URL });
}

describe("users API", () => {
  it("lists the users", async () => {
    server.use(
      http.get(`${API_URL}/users`, () =>
        HttpResponse.json([administrator, seller]),
      ),
    );

    await expect(listUsers(client())).resolves.toEqual([administrator, seller]);
  });

  it("rejects a user list outside the contract", async () => {
    server.use(
      http.get(`${API_URL}/users`, () =>
        HttpResponse.json([{ ...seller, papel: "DONO" }]),
      ),
    );

    await expect(listUsers(client())).rejects.toBeInstanceOf(ApiContractError);
  });

  it("lists the ERP salespeople with the user linked to each", async () => {
    server.use(
      http.get(`${API_URL}/users/vendedores-erp`, () =>
        HttpResponse.json(erpSalespeople),
      ),
    );

    await expect(listErpSalespeople(client())).resolves.toEqual(erpSalespeople);
  });

  it("creates a user with the typed fields", async () => {
    let sent: unknown;
    server.use(
      http.post(`${API_URL}/users`, async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json(seller, { status: 201 });
      }),
    );
    const body = {
      nome: "Patrícia Lins",
      email: "patricia@distrilux.test",
      senha: "segredo-forte",
      papel: "VENDEDOR" as const,
      codigoVendedor: "Patrícia Lins",
    };

    await expect(createUser(client(), body)).resolves.toEqual(seller);
    expect(sent).toEqual(body);
  });

  it("changes a user by id", async () => {
    let sent: unknown;
    let path = "";
    server.use(
      http.patch(`${API_URL}/users/:id`, async ({ request, params }) => {
        sent = await request.json();
        path = String(params.id);
        return HttpResponse.json({ ...seller, ativo: false });
      }),
    );

    await updateUser(client(), SELLER_ID, { ativo: false });

    expect(path).toBe(SELLER_ID);
    expect(sent).toEqual({ ativo: false });
  });

  it("sets a new password and expects no content", async () => {
    let sent: unknown;
    server.use(
      http.post(`${API_URL}/users/:id/redefinir-senha`, async ({ request }) => {
        sent = await request.json();
        return new HttpResponse(null, { status: 204 });
      }),
    );

    await expect(
      resetUserPassword(client(), SELLER_ID, "nova-senha-1"),
    ).resolves.toBeUndefined();
    expect(sent).toEqual({ senha: "nova-senha-1" });
  });

  it("keys the queries", () => {
    expect(usersQueryOptions(client()).queryKey).toEqual(["users", "list"]);
    expect(erpSalespeopleQueryOptions(client()).queryKey).toEqual([
      "users",
      "erp-salespeople",
    ]);
  });
});

describe("userErrorCode", () => {
  it.each([
    "EMAIL_JA_CADASTRADO",
    "VENDEDOR_JA_LIGADO",
    "ULTIMO_ADMINISTRADOR",
    "VENDEDOR_DESCONHECIDO",
    "VENDEDOR_SEM_CODIGO",
  ] as const)("reads %s from a refused save", (codigo) => {
    const { status, body } = problem(codigo);
    const error = new ApiError("Refused.", { status, url: "/users", body });

    expect(userErrorCode(error)).toBe(codigo);
  });

  it("reads the code, not the text", () => {
    const { status, body } = problem(
      "VENDEDOR_JA_LIGADO",
      "A user with this email already exists.",
    );
    const error = new ApiError("Refused.", { status, url: "/users", body });

    expect(userErrorCode(error)).toBe("VENDEDOR_JA_LIGADO");
  });

  it.each([
    [
      "a server failure",
      new ApiError("Boom.", { status: 500, url: "/users", body: undefined }),
    ],
    [
      "an unknown code",
      new ApiError("Refused.", {
        status: 409,
        url: "/users",
        body: { ...problem("VENDEDOR_JA_LIGADO").body, codigo: "OUTRO" },
      }),
    ],
    ["a network error", new TypeError("Failed to fetch")],
  ])("has no code for %s", (_name, error) => {
    expect(userErrorCode(error)).toBeNull();
  });
});
