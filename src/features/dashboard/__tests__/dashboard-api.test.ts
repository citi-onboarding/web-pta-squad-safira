import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { ApiContractError } from "@/shared/lib/api/errors";
import { env } from "@/shared/lib/env/env";
import { server } from "@/shared/testing/msw/server";

import { getOverdueClients } from "../api/get-overdue-clients";
import { getOverdueReceivables } from "../api/get-overdue-receivables";
import { getWeeklySummary } from "../api/get-weekly-summary";
import { contractNoticesQueryOptions } from "../queries/dashboard-query";
import {
  DELTA_ID,
  contractList,
  deltaProfile,
  overdueList,
  weeklySummary,
} from "./dashboard-test-data";

const API = env.VITE_API_URL;
function client() {
  return createApiClient({ baseUrl: API });
}

let asked: Record<string, string>[] = [];

beforeEach(() => {
  asked = [];
});

function answer(path: string, body: object) {
  server.use(
    http.get(`${API}/${path}`, ({ request }) => {
      asked.push(Object.fromEntries(new URL(request.url).searchParams));
      return HttpResponse.json(body);
    }),
  );
}

describe("getWeeklySummary", () => {
  it("asks for the current week without a date", async () => {
    answer("painel/semana", weeklySummary());

    await expect(getWeeklySummary(client(), undefined)).resolves.toEqual(
      weeklySummary(),
    );
    expect(asked).toEqual([{}]);
  });

  it("sends the chosen date", async () => {
    answer("painel/semana", weeklySummary({}, "2026-11-18"));

    await getWeeklySummary(client(), "2026-11-18");

    expect(asked).toEqual([{ data: "2026-11-18" }]);
  });

  it("refuses the old revenue names", async () => {
    const { vendasCentavos, ...rest } = weeklySummary();
    answer("painel/semana", { ...rest, faturamentoCentavos: vendasCentavos });

    await expect(getWeeklySummary(client(), undefined)).rejects.toBeInstanceOf(
      ApiContractError,
    );
  });
});

describe("getOverdueClients", () => {
  it("sends the salesperson code only when there is one", async () => {
    answer("painel/clientes-em-atraso", overdueList());

    await getOverdueClients(client(), undefined);
    await getOverdueClients(client(), "Patrícia Lins");

    expect(asked).toEqual([{}, { vendedor: "Patrícia Lins" }]);
  });

  it("requires the salesperson code of each client", async () => {
    const [first] = overdueList().itens;
    const withoutCode = Object.fromEntries(
      Object.entries(first ?? {}).filter(([key]) => key !== "codigoVendedor"),
    );
    answer("painel/clientes-em-atraso", { itens: [withoutCode] });

    await expect(getOverdueClients(client(), undefined)).rejects.toBeInstanceOf(
      ApiContractError,
    );
  });
});

describe("contractNoticesQueryOptions", () => {
  // Saving a contract reads the list again, so the notices follow it.
  it("reads the contracts under the key of the contracts list", () => {
    expect(contractNoticesQueryOptions(client(), true).queryKey).toEqual([
      "contracts",
      "list",
    ]);
  });

  it("keeps only the contracts that need notice", async () => {
    answer("contratos", contractList());
    const options = contractNoticesQueryOptions(client(), true);

    const list = await options.queryFn!({} as never);
    expect(
      options.select!(list).every(
        (item) =>
          item.situacao === "AVISAR" ||
          item.situacao === "PRAZO_DE_AVISO_VENCIDO",
      ),
    ).toBe(true);
    expect(asked).toEqual([{}]);
  });
});

describe("getOverdueReceivables", () => {
  it("reads only the overdue receivables of the client profile", async () => {
    answer(`clientes/${DELTA_ID}`, deltaProfile);

    await expect(getOverdueReceivables(client(), DELTA_ID)).resolves.toEqual(
      deltaProfile.titulosVencidos,
    );
  });
});
