import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { ApiContractError, ApiError } from "@/shared/lib/api/errors";
import { server } from "@/shared/testing/msw/server";

import { createContract } from "../api/create-contract";
import { listContracts } from "../api/list-contracts";
import { contractSaveProblem } from "../lib/contract-save-problem";
import { contractsQueryOptions } from "../queries/contracts-query";
import {
  contractDetail,
  contractItem,
  contractList,
} from "./contract-test-data";

const API_URL = "http://api.test";
const api = () => createApiClient({ baseUrl: API_URL });

const NEW_CONTRACT = {
  numero: "CT-EX-01",
  clienteId: "20000000-0000-4000-8000-000000000001",
  inicio: "2026-01-15",
  fim: "2027-01-14",
  avisoPrevioDias: 30,
  antecedenciaAvisoDias: 30,
  renovacaoAutomatica: false,
  temAditivo: false,
  arquivo: "CT-EX-01.pdf",
};

describe("listContracts", () => {
  it("reads the list and the summary", async () => {
    server.use(
      http.get(`${API_URL}/contratos`, () => HttpResponse.json(contractList())),
    );

    await expect(listContracts(api())).resolves.toEqual(contractList());
  });

  it("rejects a status outside the contract", async () => {
    server.use(
      http.get(`${API_URL}/contratos`, () =>
        HttpResponse.json(
          contractList([contractItem({ situacao: "OUTRA" as "EM_DIA" })]),
        ),
      ),
    );

    await expect(listContracts(api())).rejects.toBeInstanceOf(ApiContractError);
  });

  it("rejects a renamed field", async () => {
    const withoutLeadTime: Record<string, unknown> = { ...contractItem() };
    delete withoutLeadTime.antecedenciaAvisoDias;
    server.use(
      http.get(`${API_URL}/contratos`, () =>
        HttpResponse.json({
          ...contractList([]),
          contratos: [{ ...withoutLeadTime, antecedencia: 30 }],
        }),
      ),
    );

    await expect(listContracts(api())).rejects.toBeInstanceOf(ApiContractError);
  });

  it("keys the query without inputs", () => {
    expect(contractsQueryOptions(api()).queryKey).toEqual([
      "contracts",
      "list",
    ]);
  });
});

describe("createContract", () => {
  it("posts the body as it is and reads the saved contract", async () => {
    let received: unknown;
    server.use(
      http.post(`${API_URL}/contratos`, async ({ request }) => {
        received = await request.json();
        return HttpResponse.json(contractDetail(), { status: 201 });
      }),
    );

    await expect(createContract(api(), NEW_CONTRACT)).resolves.toEqual(
      contractDetail(),
    );
    expect(received).toEqual(NEW_CONTRACT);
  });
});

describe("contractSaveProblem", () => {
  function problem(status: number, body: object) {
    return new ApiError("refused", {
      status,
      url: `${API_URL}/contratos`,
      body: {
        type: "https://distrilux.dev/problems/x",
        title: "Refused",
        status,
        detail: "For developers.",
        instance: "/contratos",
        requestId: "r1",
        ...body,
      },
    });
  }

  it.each([
    [409, "CONTRATO_JA_CADASTRADO"],
    [422, "CLIENTE_NAO_ENCONTRADO"],
    [422, "DOCUMENTO_NAO_ENCONTRADO"],
  ] as const)("reads %d %s by its codigo", (status, codigo) => {
    expect(contractSaveProblem(problem(status, { codigo }))).toBe(codigo);
  });

  it.each(["fim", "avisoPrevioDias"])(
    "reads a 400 that names %s as an invalid end date",
    (path) => {
      expect(
        contractSaveProblem(
          problem(400, { errors: [{ path, message: "Too early." }] }),
        ),
      ).toBe("FIM_INVALIDO");
    },
  );

  it.each([
    [
      "a 400 about another field",
      problem(400, { errors: [{ path: "numero", message: "x" }] }),
    ],
    ["an unknown codigo", problem(409, { codigo: "OUTRO" })],
    ["a 500", problem(500, {})],
    ["a network failure", new TypeError("Failed to fetch")],
  ])("reads %s as an unexpected failure", (_, error) => {
    expect(contractSaveProblem(error)).toBeNull();
  });
});
