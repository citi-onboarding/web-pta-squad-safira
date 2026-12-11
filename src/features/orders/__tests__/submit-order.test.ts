import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";
import { server } from "@/shared/testing/msw/server";

import { SUBMIT_TIMEOUT_MS, submitOrder } from "../api/submit-order";
import {
  API_URL,
  ORDER_ID,
  cabo,
  createTestClient,
  line,
  order,
  submissionProblem,
} from "./order-test-data";

const SUBMIT_URL = `${API_URL}/pedidos/${ORDER_ID}/enviar`;
// BACK-08 requires the total the person confirmed on screen in every send.
const BODY = { totalConfirmadoCentavos: 57_980 };

function serveSubmit(answer: Response) {
  const bodies: unknown[] = [];
  server.use(
    http.post(SUBMIT_URL, async ({ request }) => {
      bodies.push(await request.json());
      return answer;
    }),
  );
  return bodies;
}

describe("submitOrder", () => {
  it("posts the confirmed total and returns the sent order", async () => {
    const sent = order({
      itens: [line(cabo, 2)],
      status: "ENVIADO_AO_ERP",
      numeroErp: "P-1001",
    });
    const bodies = serveSubmit(HttpResponse.json(sent));

    const result = await submitOrder(createTestClient(), ORDER_ID, BODY);

    expect(bodies).toEqual([BODY]);
    expect(result).toEqual({ kind: "sent", order: sent });
  });

  it("sends the confirmed total after a price change", async () => {
    const bodies = serveSubmit(
      HttpResponse.json(order({ status: "ENVIADO_AO_ERP", numeroErp: "P-1" })),
    );

    await submitOrder(createTestClient(), ORDER_ID, {
      totalConfirmadoCentavos: 12_500,
    });

    expect(bodies).toEqual([{ totalConfirmadoCentavos: 12_500 }]);
  });

  it("waits up to 150 s, because the server may take 2 minutes", async () => {
    const sent = order({ status: "ENVIADO_AO_ERP", numeroErp: "P-1001" });
    const request = vi.fn().mockResolvedValue(sent);
    const client: ApiClient = {
      request,
      serverNow: () => Date.now(),
      download: () => Promise.reject(new Error("Not used.")),
    };

    await submitOrder(client, ORDER_ID, BODY);

    expect(SUBMIT_TIMEOUT_MS).toBe(150_000);
    expect(request).toHaveBeenCalledWith(
      `pedidos/${ORDER_ID}/enviar`,
      expect.objectContaining({
        method: "POST",
        body: BODY,
        timeoutMs: 150_000,
      }),
    );
  });

  it.each([
    [409, "JA_EM_ENVIO", { statusPedido: "ENVIANDO" }],
    [
      409,
      "PRECOS_MUDARAM",
      {
        itens: [
          {
            produto: "Cabo flexível",
            antesCentavos: 10_000,
            agoraCentavos: 12_500,
          },
        ],
        totalAnteriorCentavos: 10_000,
        novoTotalCentavos: 12_500,
      },
    ],
    [
      422,
      "CREDITO_INSUFICIENTE",
      {
        credito: order().credito,
        totalCentavos: 1_250_000,
        excedenteCentavos: 50_000,
      },
    ],
    [422, "CLIENTE_NAO_ATIVO", { statusCliente: "NAO_ENCONTRADO" }],
    [422, "ERP_RECUSOU", { motivo: "produto indisponível" }],
    [502, "ERRO_DE_ENVIO", {}],
    [503, "CREDITO_NAO_CONFERIDO", {}],
    [503, "PRECOS_NAO_CONFERIDOS", {}],
    [
      422,
      "PRODUTO_INDISPONIVEL",
      { produtos: [{ produto: "P9001", descricao: cabo.descricao }] },
    ],
    [422, "PEDIDO_SEM_ITENS", {}],
    [409, "ENVIO_NAO_PERMITIDO", { statusPedido: "AGUARDANDO_FINANCEIRO" }],
  ] as const)(
    "returns the %i %s refusal with its fields",
    async (status, codigo, fields) => {
      serveSubmit(
        HttpResponse.json(submissionProblem(status, codigo, fields), {
          status,
        }),
      );

      const result = await submitOrder(createTestClient(), ORDER_ID, BODY);

      expect(result).toEqual({
        kind: "refused",
        problem: expect.objectContaining({ codigo, ...fields }) as unknown,
      });
    },
  );

  it("accepts a price change with no item, for a confirmed total out of date", async () => {
    serveSubmit(
      HttpResponse.json(
        submissionProblem(409, "PRECOS_MUDARAM", {
          itens: [],
          totalAnteriorCentavos: 10_000,
          novoTotalCentavos: 12_500,
        }),
        { status: 409 },
      ),
    );

    const result = await submitOrder(createTestClient(), ORDER_ID, BODY);

    expect(result).toEqual({
      kind: "refused",
      problem: expect.objectContaining({
        codigo: "PRECOS_MUDARAM",
        itens: [],
      }) as unknown,
    });
  });

  it("accepts a credit refusal with only the limit the screen shows and no excess", async () => {
    serveSubmit(
      HttpResponse.json(
        submissionProblem(422, "CREDITO_INSUFICIENTE", {
          credito: { limiteDisponivelCentavos: 1_250_000 },
          totalCentavos: 1_250_000,
          excedenteCentavos: 0,
        }),
        { status: 422 },
      ),
    );

    const result = await submitOrder(createTestClient(), ORDER_ID, BODY);

    expect(result).toEqual({
      kind: "refused",
      problem: expect.objectContaining({
        codigo: "CREDITO_INSUFICIENTE",
      }) as unknown,
    });
  });

  it("throws a failure without a submission code", async () => {
    serveSubmit(HttpResponse.json({ status: 500 }, { status: 500 }));

    await expect(
      submitOrder(createTestClient(), ORDER_ID, BODY),
    ).rejects.toBeInstanceOf(ApiError);
  });

  it("throws a refusal whose fields do not match its code", async () => {
    serveSubmit(
      HttpResponse.json(submissionProblem(409, "JA_EM_ENVIO"), { status: 409 }),
    );

    await expect(
      submitOrder(createTestClient(), ORDER_ID, BODY),
    ).rejects.toBeInstanceOf(ApiError);
  });

  it("throws an order already being sent whose status is not ENVIANDO", async () => {
    serveSubmit(
      HttpResponse.json(
        submissionProblem(409, "JA_EM_ENVIO", {
          statusPedido: "AGUARDANDO_FINANCEIRO",
        }),
        { status: 409 },
      ),
    );

    await expect(
      submitOrder(createTestClient(), ORDER_ID, BODY),
    ).rejects.toBeInstanceOf(ApiError);
  });

  it("throws a submission not allowed for a status the contract does not list", async () => {
    serveSubmit(
      HttpResponse.json(
        submissionProblem(409, "ENVIO_NAO_PERMITIDO", {
          statusPedido: "RASCUNHO",
        }),
        { status: 409 },
      ),
    );

    await expect(
      submitOrder(createTestClient(), ORDER_ID, BODY),
    ).rejects.toBeInstanceOf(ApiError);
  });

  it("throws a success answer that is not an order sent to the ERP", async () => {
    serveSubmit(HttpResponse.json(order({ itens: [line(cabo, 2)] })));

    await expect(
      submitOrder(createTestClient(), ORDER_ID, BODY),
    ).rejects.toThrow();
  });
});

describe("submitOrder: expired contract", () => {
  it("returns the CONTRATO_VENCIDO refusal with its date", async () => {
    serveSubmit(
      HttpResponse.json(
        submissionProblem(422, "CONTRATO_VENCIDO", {
          contratoVencidoEm: "2026-12-09",
        }),
        { status: 422 },
      ),
    );

    await expect(
      submitOrder(createTestClient(), ORDER_ID, BODY),
    ).resolves.toMatchObject({
      kind: "refused",
      problem: {
        codigo: "CONTRATO_VENCIDO",
        contratoVencidoEm: "2026-12-09",
      },
    });
  });
});
