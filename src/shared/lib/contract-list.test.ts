import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { server } from "@/shared/testing/msw/server";

import { contractListQueryOptions, listContracts } from "./contract-list";

const API_URL = "http://api.test";
const api = () => createApiClient({ baseUrl: API_URL });

const ITEM = {
  id: "30000000-0000-4000-8000-000000000001",
  numero: "CT-SEED-01",
  cliente: {
    id: "20000000-0000-4000-8000-000000000002",
    codigoErp: "C9002",
    razaoSocial: "Construtora Escarpa S.A.",
  },
  inicio: "2026-03-09",
  fim: "2027-03-09",
  avisoPrevioDias: 30,
  antecedenciaAvisoDias: 30,
  renovacaoAutomatica: false,
  temAditivo: false,
  dataLimiteAviso: "2027-02-07",
  situacao: "AVISAR",
  diasAteDataLimite: 20,
  avisoTratadoEm: null,
  avisoTratadoPorNome: null,
};

const SUMMARY = { emDia: 0, avisar: 1, prazoDeAvisoVencido: 0, vencido: 0 };

describe("contract list", () => {
  it("reads a notice already handled", async () => {
    const handled = {
      ...ITEM,
      avisoTratadoEm: "2026-12-09T13:00:00.000Z",
      avisoTratadoPorNome: "Fernanda Cavalcanti",
    };
    server.use(
      http.get(`${API_URL}/contratos`, () =>
        HttpResponse.json({ contratos: [handled], resumo: SUMMARY }),
      ),
    );

    await expect(listContracts(api())).resolves.toEqual({
      contratos: [handled],
      resumo: SUMMARY,
    });
  });

  // E03 (backend #76): the server names who handled the notice.
  it("reads who handled a notice", async () => {
    const handled = {
      ...ITEM,
      avisoTratadoEm: "2026-12-09T13:00:00.000Z",
      avisoTratadoPorNome: "Fernanda Cavalcanti",
    };
    server.use(
      http.get(`${API_URL}/contratos`, () =>
        HttpResponse.json({ contratos: [handled], resumo: SUMMARY }),
      ),
    );

    await expect(listContracts(api())).resolves.toEqual({
      contratos: [handled],
      resumo: SUMMARY,
    });
  });

  it("keeps every contract under one key, read by every screen", () => {
    expect(contractListQueryOptions(api()).queryKey).toEqual([
      "contracts",
      "list",
    ]);
  });
});
