import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { ApiContractError } from "@/shared/lib/api/errors";
import { createApiClient } from "@/shared/lib/api/create-client";
import { server } from "@/shared/testing/msw/server";

import { listNotices, noticesQueryOptions } from "./notices";

const API_URL = "http://api.test";
const api = () => createApiClient({ baseUrl: API_URL });

const CONTRACT = {
  id: "30000000-0000-4000-8000-000000000003",
  numero: "CT-SEED-03",
  cliente: {
    id: "20000000-0000-4000-8000-000000000002",
    codigoErp: "C9002",
    razaoSocial: "Construtora Escarpa S.A.",
  },
  inicio: "2026-03-09",
  fim: "2027-01-04",
  avisoPrevioDias: 30,
  antecedenciaAvisoDias: 30,
  renovacaoAutomatica: false,
  temAditivo: false,
  dataLimiteAviso: "2026-12-05",
  situacao: "PRAZO_DE_AVISO_VENCIDO",
  diasAteDataLimite: -5,
  avisoTratadoEm: null,
  avisoTratadoPorNome: null,
};

const ORDER = {
  id: "50000000-0000-4000-8000-000000000001",
  numero: 42,
  cliente: CONTRACT.cliente,
  vendedor: {
    id: "40000000-0000-4000-8000-000000000002",
    nome: "Patrícia Lins",
  },
  totalCentavos: 125_000,
  aguardandoDesde: "2026-12-04T18:00:00.000Z",
};

function answer(body: unknown) {
  server.use(
    http.get(`${API_URL}/avisos`, () =>
      HttpResponse.json(body as Record<string, unknown>),
    ),
  );
}

describe("notices", () => {
  it("reads the contract notices and the orders waiting for finance", async () => {
    answer({ contratos: [CONTRACT], pedidos: [ORDER] });

    await expect(listNotices(api())).resolves.toEqual({
      contratos: [CONTRACT],
      pedidos: [ORDER],
    });
  });

  it("refuses an order with a field the contract does not publish", async () => {
    answer({ contratos: [], pedidos: [{ ...ORDER, status: "X" }] });

    await expect(listNotices(api())).rejects.toBeInstanceOf(ApiContractError);
  });

  it("keeps the notices under one key, read by the dashboard and the menu", () => {
    expect(noticesQueryOptions(api(), true).queryKey).toEqual(["notices"]);
  });
});
