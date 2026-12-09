import { http, HttpResponse } from "msw";
import type { JsonBodyType } from "msw";
import { describe, expect, it } from "vitest";

import { ApiContractError, ApiError } from "@/shared/lib/api/errors";
import { server } from "@/shared/testing/msw/server";

import { getChurnRiskList } from "../api/get-churn-risk-list";
import { recordChurnRiskContact } from "../api/record-churn-risk-contact";
import { churnRiskListQueryOptions } from "../queries/churn-risk-query";
import {
  API_URL,
  RISCO_ALTO_ID,
  contactProblem,
  createTestClient,
  currentContact,
  highRisk,
  mediumRisk,
  riskList,
} from "./churn-risk-test-data";

function answerList(body: JsonBodyType = riskList(), status = 200) {
  const asked: URLSearchParams[] = [];
  server.use(
    http.get(`${API_URL}/clientes-em-risco`, ({ request }) => {
      asked.push(new URL(request.url).searchParams);
      return HttpResponse.json(body, { status });
    }),
  );
  return asked;
}

describe("getChurnRiskList", () => {
  it("asks without parameters when no filter is in use", async () => {
    const asked = answerList();

    const list = await getChurnRiskList(createTestClient(), {});

    expect([...asked[0].keys()]).toEqual([]);
    expect(list.itens.map((item) => item.cliente.codigoErp)).toEqual([
      "C9001",
      "C9003",
    ]);
  });

  it("sends the salesperson and the segment filters", async () => {
    const asked = answerList();

    await getChurnRiskList(createTestClient(), {
      vendedor: "Patrícia Lins",
      segmento: "Construtora",
    });

    expect(Object.fromEntries(asked[0])).toEqual({
      vendedor: "Patrícia Lins",
      segmento: "Construtora",
    });
  });

  it("does not send blank filters", async () => {
    const asked = answerList();

    await getChurnRiskList(createTestClient(), { vendedor: "", segmento: "" });

    expect([...asked[0].keys()]).toEqual([]);
  });

  it("reads the list before any calculation", async () => {
    answerList({ calculadoEm: null, segmentos: [], vendedores: [], itens: [] });

    const list = await getChurnRiskList(createTestClient(), {});

    expect(list.calculadoEm).toBeNull();
  });

  it("reads a contact with its result and an older contact without it", async () => {
    const list = riskList([
      highRisk({ contato: currentContact() }),
      mediumRisk({
        contato: currentContact({ resultado: null, proximaAcao: null }),
      }),
    ]);
    answerList(list);

    await expect(getChurnRiskList(createTestClient(), {})).resolves.toEqual(
      list,
    );
  });

  it("refuses an unknown contact result", async () => {
    answerList(
      riskList([
        highRisk({
          contato: {
            ...currentContact(),
            resultado: "TALVEZ" as "SEM_INTERESSE",
          },
        }),
      ]),
    );

    await expect(
      getChurnRiskList(createTestClient(), {}),
    ).rejects.toBeInstanceOf(ApiContractError);
  });

  it("refuses a low-risk item, which the contract never lists", async () => {
    answerList(riskList([highRisk({ faixa: "BAIXO" as "ALTO" })]));

    await expect(
      getChurnRiskList(createTestClient(), {}),
    ).rejects.toBeInstanceOf(ApiContractError);
  });

  it("throws a server failure", async () => {
    answerList({ title: "Error" }, 500);

    await expect(
      getChurnRiskList(createTestClient(), {}),
    ).rejects.toBeInstanceOf(ApiError);
  });
});

describe("churnRiskListQueryOptions", () => {
  it("keys the list by scope and filters", () => {
    const client = createTestClient();

    expect(
      churnRiskListQueryOptions(client, { segmento: "Revenda" }, "all")
        .queryKey,
    ).toEqual(["churn-risk", "list", "all", { segmento: "Revenda" }]);
  });
});

describe("recordChurnRiskContact", () => {
  function answerContact(body: JsonBodyType, status = 200) {
    const calls: { method: string; body: string }[] = [];
    server.use(
      http.post(
        `${API_URL}/clientes-em-risco/:riscoId/contato`,
        async ({ request, params }) => {
          calls.push({
            method: `${request.method} ${String(params.riscoId)}`,
            body: await request.text(),
          });
          return HttpResponse.json(body, {
            status,
            headers:
              status === 409
                ? { "Content-Type": "application/problem+json" }
                : undefined,
          });
        },
      ),
    );
    return calls;
  }

  const INPUT = {
    resultado: "VAI_VOLTAR_A_COMPRAR",
    proximaAcao: "Ligar na segunda para fechar o pedido.",
  } as const;

  it("records the contact with the result and the next action and returns the updated item", async () => {
    const updated = highRisk({
      contato: currentContact(),
    });
    const calls = answerContact(updated);

    const result = await recordChurnRiskContact(
      createTestClient(),
      RISCO_ALTO_ID,
      INPUT,
    );

    expect(calls).toEqual([
      { method: `POST ${RISCO_ALTO_ID}`, body: JSON.stringify(INPUT) },
    ]);
    expect(result).toEqual({ kind: "recorded", item: updated });
  });

  it("tells a contact that was already recorded", async () => {
    answerContact(contactProblem("CONTATO_JA_REGISTRADO"), 409);

    await expect(
      recordChurnRiskContact(createTestClient(), RISCO_ALTO_ID, INPUT),
    ).resolves.toEqual({ kind: "already-recorded" });
  });

  it("tells an outdated risk", async () => {
    answerContact(contactProblem("RISCO_DESATUALIZADO"), 409);

    await expect(
      recordChurnRiskContact(createTestClient(), RISCO_ALTO_ID, INPUT),
    ).resolves.toEqual({ kind: "outdated" });
  });

  it("treats a missing risk as outdated", async () => {
    answerContact({ title: "Not Found", status: 404 }, 404);

    await expect(
      recordChurnRiskContact(createTestClient(), RISCO_ALTO_ID, INPUT),
    ).resolves.toEqual({ kind: "outdated" });
  });

  it("throws any other failure", async () => {
    answerContact({ title: "Error" }, 500);

    await expect(
      recordChurnRiskContact(createTestClient(), RISCO_ALTO_ID, INPUT),
    ).rejects.toBeInstanceOf(ApiError);
  });

  it("throws a 409 without a known code", async () => {
    answerContact({ title: "Conflict", status: 409 }, 409);

    await expect(
      recordChurnRiskContact(createTestClient(), RISCO_ALTO_ID, INPUT),
    ).rejects.toBeInstanceOf(ApiError);
  });
});
