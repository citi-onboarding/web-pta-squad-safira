import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiContractError, ApiError } from "@/shared/lib/api/errors";
import { server } from "@/shared/testing/msw/server";

import { chooseTriageClient } from "../api/choose-triage-client";
import { discardTriage } from "../api/discard-triage";
import { getTriage } from "../api/get-triage";
import { getTriageFile } from "../api/get-triage-file";
import { openOrderFromDocument } from "../api/open-order-from-document";
import { saveDraftItems } from "../api/save-draft-items";
import { uploadDocument } from "../api/upload-document";
import {
  chooseProblem,
  confirmProblem,
  uploadProblem,
} from "../lib/triage-problems";
import {
  triageFileQueryOptions,
  triageQueryOptions,
} from "../queries/triage-query";
import {
  CONTRACT_PROPOSAL,
  JACANA,
  ORDER_ID,
  TRIAGE_ID,
  contractResult,
  orderByNameResult,
  orderResult,
  otherResult,
  pdfFile,
  unreadResult,
} from "./triage-test-data";

const API_URL = "http://api.test";
const api = () => createApiClient({ baseUrl: API_URL });

function problem(status: number, extra: object = {}) {
  return new ApiError("refused", {
    status,
    url: `${API_URL}/triagem`,
    body: {
      type: "https://distrilux.dev/problems/x",
      title: "Refused",
      status,
      detail: "For developers.",
      instance: "/triagem",
      requestId: "r1",
      ...extra,
    },
  });
}

describe("uploadDocument", () => {
  it("sends the file and the client as multipart and waits up to 90 s", async () => {
    const request = vi
      .fn<ApiClient["request"]>()
      .mockResolvedValue(orderResult());
    const client: ApiClient = {
      request: request as ApiClient["request"],
      download: vi.fn(),
      serverNow: () => Date.now(),
    };
    const file = pdfFile();

    await uploadDocument(client, { arquivo: file, clienteId: JACANA.id });

    const [path, options] = request.mock.calls[0];
    expect(path).toBe("triagem");
    expect(options.method).toBe("POST");
    expect(options.timeoutMs).toBe(90_000);
    const body = options.body as FormData;
    expect(body).toBeInstanceOf(FormData);
    expect(body.get("arquivo")).toBe(file);
    expect(body.get("clienteId")).toBe(JACANA.id);
  });

  it("sends no client when the page has none", async () => {
    const request = vi
      .fn<ApiClient["request"]>()
      .mockResolvedValue(orderResult());
    const client: ApiClient = {
      request: request as ApiClient["request"],
      download: vi.fn(),
      serverNow: () => Date.now(),
    };

    await uploadDocument(client, { arquivo: pdfFile(), clienteId: null });

    const body = request.mock.calls[0][1].body as FormData;
    expect(body.has("clienteId")).toBe(false);
  });

  it("reads the recorded triage from the server", async () => {
    let received: FormData | undefined;
    server.use(
      http.post(`${API_URL}/triagem`, async ({ request }) => {
        received = await request.formData();
        return HttpResponse.json(orderResult(), { status: 201 });
      }),
    );

    await expect(
      uploadDocument(api(), { arquivo: pdfFile(), clienteId: null }),
    ).resolves.toEqual(orderResult());
    // jsdom's File loses its name on the way through MSW ("blob"); the test
    // above checks the File itself.
    expect((received?.get("arquivo") as File).type).toBe("application/pdf");
  });
});

describe("getTriage", () => {
  it.each([
    ["an order identified by CNPJ", orderResult()],
    ["an order by name", orderByNameResult()],
    ["a contract", contractResult()],
    // IA-04 (backend #75): the server sends the contract proposal.
    [
      "a contract with its proposal",
      contractResult({ contrato: CONTRACT_PROPOSAL } as never),
    ],
    ["another document", otherResult()],
    ["an unread document", unreadResult()],
    [
      "a discarded unread document",
      unreadResult({ situacao: "DESCARTADO" } as never),
    ],
    ["a confirmed order", orderResult({ situacao: "CONFIRMADO" } as never)],
  ])("reads %s", async (_, result) => {
    server.use(
      http.get(`${API_URL}/triagem/${TRIAGE_ID}`, () =>
        HttpResponse.json(result),
      ),
    );

    await expect(getTriage(api(), TRIAGE_ID)).resolves.toEqual(result);
  });

  it.each([
    ["an unknown field", { ...orderResult(), extra: 1 }],
    ["an unknown type", { ...orderResult(), tipo: "BOLETO" }],
    // IA-04: the proposal is read with the server's exact shape.
    [
      "a contract proposal with an unknown field",
      contractResult({ contrato: { ...CONTRACT_PROPOSAL, extra: 1 } } as never),
    ],
    [
      "a contract proposal with an unknown alert",
      contractResult({
        contrato: {
          ...CONTRACT_PROPOSAL,
          alertas: [{ categoria: "OUTRO_ALERTA", detalhe: "x" }],
        },
      } as never),
    ],
    ["an unread result with a type", { ...unreadResult(), tipo: "PEDIDO" }],
    [
      "a quantity of 2.5",
      orderResult({
        pedido: {
          ...orderResult().pedido!,
          itens: [{ ...orderResult().pedido!.itens[0], quantidade: 2.5 }],
        },
      }),
    ],
  ])("rejects %s", async (_, body) => {
    server.use(
      http.get(`${API_URL}/triagem/${TRIAGE_ID}`, () =>
        HttpResponse.json(body),
      ),
    );

    await expect(getTriage(api(), TRIAGE_ID)).rejects.toBeInstanceOf(
      ApiContractError,
    );
  });

  it("keys the query by the triage", () => {
    expect(triageQueryOptions(api(), TRIAGE_ID).queryKey).toEqual([
      "triage",
      TRIAGE_ID,
    ]);
  });

  it("keys the file apart, so reading the result again keeps the PDF", () => {
    expect(triageFileQueryOptions(api(), TRIAGE_ID).queryKey).toEqual([
      "triage-file",
      TRIAGE_ID,
    ]);
  });
});

describe("the other triage routes", () => {
  it("downloads the document", async () => {
    server.use(
      http.get(
        `${API_URL}/triagem/${TRIAGE_ID}/arquivo`,
        () =>
          new HttpResponse("%PDF-1.7", {
            headers: { "Content-Type": "application/pdf" },
          }),
      ),
    );

    const file = await getTriageFile(api(), TRIAGE_ID);

    expect(await file.text()).toBe("%PDF-1.7");
  });

  it("chooses the client", async () => {
    let received: unknown;
    server.use(
      http.put(
        `${API_URL}/triagem/${TRIAGE_ID}/cliente`,
        async ({ request }) => {
          received = await request.json();
          return HttpResponse.json(orderResult());
        },
      ),
    );

    await expect(
      chooseTriageClient(api(), TRIAGE_ID, JACANA.id),
    ).resolves.toEqual(orderResult());
    expect(received).toEqual({ clienteId: JACANA.id });
  });

  it("discards the triage", async () => {
    const discarded = orderResult({ situacao: "DESCARTADO" } as never);
    server.use(
      http.post(`${API_URL}/triagem/${TRIAGE_ID}/descartar`, () =>
        HttpResponse.json(discarded),
      ),
    );

    await expect(discardTriage(api(), TRIAGE_ID)).resolves.toEqual(discarded);
  });
});

describe("the order from the document", () => {
  it("opens the draft with the client and the document", async () => {
    let received: unknown;
    server.use(
      http.post(`${API_URL}/pedidos`, async ({ request }) => {
        received = await request.json();
        return HttpResponse.json(
          { id: ORDER_ID, numero: 41, status: "RASCUNHO" },
          { status: 201 },
        );
      }),
    );

    await expect(
      openOrderFromDocument(api(), {
        clienteId: JACANA.id,
        documentoId: TRIAGE_ID,
      }),
    ).resolves.toEqual({ id: ORDER_ID });
    expect(received).toEqual({ clienteId: JACANA.id, documentoId: TRIAGE_ID });
  });

  it("sends the reviewed items", async () => {
    let received: unknown;
    server.use(
      http.put(`${API_URL}/pedidos/${ORDER_ID}/itens`, async ({ request }) => {
        received = await request.json();
        return HttpResponse.json({ id: ORDER_ID, itens: [] });
      }),
    );

    await saveDraftItems(api(), ORDER_ID, [
      { produtoId: JACANA.id, quantidade: 3 },
    ]);

    expect(received).toEqual({
      itens: [{ produtoId: JACANA.id, quantidade: 3 }],
    });
  });
});

describe("problems by codigo", () => {
  it.each([
    [problem(503, { codigo: "IA_INDISPONIVEL" }), "IA_INDISPONIVEL"],
    [
      problem(422, { codigo: "CLIENTE_NAO_ENCONTRADO" }),
      "CLIENTE_NAO_ENCONTRADO",
    ],
    [problem(400, { errors: [] }), null],
    [new TypeError("Failed to fetch"), null],
  ])("reads an upload refusal", (error, codigo) => {
    expect(uploadProblem(error)).toBe(codigo);
  });

  it.each([
    [
      problem(422, { codigo: "CLIENTE_NAO_ENCONTRADO" }),
      "CLIENTE_NAO_ENCONTRADO",
    ],
    [problem(409, { codigo: "DOCUMENTO_JA_CONFIRMADO" }), "CONFLICT"],
    [problem(409, { codigo: "DOCUMENTO_JA_DESCARTADO" }), "CONFLICT"],
    [problem(409, { codigo: "DOCUMENTO_EM_ERRO" }), "CONFLICT"],
    [problem(500), null],
  ])("reads a refused client choice", (error, codigo) => {
    expect(chooseProblem(error)).toBe(codigo);
  });

  it.each([
    [problem(422, { codigo: "CLIENTE_BLOQUEADO" }), "CLIENTE_BLOQUEADO"],
    [problem(422, { codigo: "CLIENTE_INATIVO" }), "CLIENTE_INATIVO"],
    [
      problem(409, { codigo: "DOCUMENTO_JA_CONFIRMADO" }),
      "DOCUMENTO_JA_CONFIRMADO",
    ],
    [
      problem(422, { codigo: "DOCUMENTO_DE_OUTRO_CLIENTE" }),
      "DOCUMENTO_RECUSADO",
    ],
    [problem(422, { codigo: "DOCUMENTO_INVALIDO" }), "DOCUMENTO_RECUSADO"],
    [
      problem(422, { codigo: "DOCUMENTO_NAO_ENCONTRADO" }),
      "DOCUMENTO_RECUSADO",
    ],
    [problem(404), null],
  ])("reads a refused confirmation", (error, codigo) => {
    expect(confirmProblem(error)).toBe(codigo);
  });
});
