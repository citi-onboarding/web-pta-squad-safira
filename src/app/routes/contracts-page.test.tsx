import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { delay, http, HttpResponse } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { beforeEach, describe, expect, it } from "vitest";

import { createAuthApiClient } from "@/features/auth/api/auth-api-client";
import { AuthApiClientProvider } from "@/features/auth/components/auth-api-client-provider";
import { useAuthApiClient } from "@/features/auth/components/auth-api-client-context";
import {
  CLIENT_C9001,
  clientPage,
  contractDetail,
  contractItem,
  contractList,
  manyContracts,
  seedContracts,
} from "@/features/contracts/__tests__/contract-test-data";
import { ContractReviewForm } from "@/features/contracts/components/contract-review-form";
import type { ContractList } from "@/shared/lib/contract-list";
import { env } from "@/shared/lib/env/env";
import { server } from "@/shared/testing/msw/server";

import { routes } from "../router";

const API = env.VITE_API_URL;

type Role = "GERENTE" | "VENDEDOR" | "FINANCEIRO" | "ADMINISTRADOR";

let listAsked = 0;

function answerContracts(
  answer: () => ContractList | Response | Promise<Response> = () =>
    contractList(),
) {
  server.use(
    http.get(`${API}/contratos`, async () => {
      listAsked += 1;
      const result = await answer();
      return result instanceof Response ? result : HttpResponse.json(result);
    }),
  );
}

function failure() {
  return HttpResponse.json(
    { title: "Internal Server Error", status: 500, detail: "Failed." },
    { status: 500 },
  );
}

beforeEach(() => {
  listAsked = 0;
  answerContracts();
});

// The review form as the triage will open it (IA-04), next to the app routes.
function ReviewHarness() {
  return (
    <ContractReviewForm
      client={useAuthApiClient()}
      initialValues={{
        numero: "CT-EX-01",
        cliente: CLIENT_C9001,
        inicio: "2026-01-15",
        fim: "2027-01-14",
        avisoPrevioDias: 30,
        renovacaoAutomatica: false,
        temAditivo: false,
        arquivo: "CT-EX-01.pdf",
      }}
    />
  );
}

function renderAt(path: string, role: Role = "GERENTE") {
  server.use(
    http.get(`${API}/auth/me`, () =>
      HttpResponse.json({
        id: "3f1c2a4e-8b7d-4c6a-9e2f-1a2b3c4d5e6f",
        nome: "Fernanda Cavalcanti",
        papel: role,
      }),
    ),
  );
  const router = createMemoryRouter(
    [{ path: "/conferir-contrato", element: <ReviewHarness /> }, ...routes],
    { initialEntries: [path] },
  );
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 0 } },
  });
  render(
    <QueryClientProvider client={queryClient}>
      <AuthApiClientProvider client={createAuthApiClient()}>
        <RouterProvider router={router} />
      </AuthApiClientProvider>
    </QueryClientProvider>,
  );
  return router;
}

function address(router: ReturnType<typeof renderAt>) {
  return `${router.state.location.pathname}${router.state.location.search}`;
}

async function findTable() {
  return within(
    await screen.findByRole("table", { name: "Contratos de fornecimento" }),
  );
}

// The contract numbers in the table, in order.
async function numbersInTable() {
  const table = await findTable();
  return table
    .getAllByRole("row")
    .slice(1)
    .map((row) => within(row).getByText(/^CT-/).textContent);
}

async function rowOf(numero: string) {
  const table = await findTable();
  const row = table.getByText(numero).closest("tr");
  if (row === null) throw new Error(`No row for ${numero}`);
  return within(row);
}

const filter = () => screen.getByRole("combobox", { name: "Situação" });

describe("contracts page", () => {
  it("lists the contracts in the server's order with every column", async () => {
    renderAt("/contratos");

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Contratos de fornecimento",
      }),
    ).toBeVisible();
    expect(
      screen.getByText(
        "Ordenados pela data limite de aviso mais próxima. Data limite = fim da vigência − aviso prévio.",
      ),
    ).toBeVisible();
    const table = await findTable();
    expect(
      table.getAllByRole("columnheader").map((cell) => cell.textContent),
    ).toEqual([
      "Cliente",
      "Contrato",
      "Fim da vigência",
      "Aviso prévio",
      "Data limite de aviso",
      "Situação",
    ]);
    expect(await numbersInTable()).toEqual([
      "CT-SEED-04",
      "CT-SEED-03",
      "CT-SEED-02",
      "CT-SEED-01",
    ]);
    const expired = await rowOf("CT-SEED-04");
    expect(expired.getByText("Comercial Jaçanã Ltda")).toBeVisible();
    expect(expired.getByText("C9001")).toBeVisible();
    expect(expired.getByText("29/11/2026")).toBeVisible();
    expect(expired.getByText("30 dias")).toBeVisible();
    expect(expired.getByText("30/10/2026")).toBeVisible();
  });

  it("reads one day of notice in the singular", async () => {
    answerContracts(() => contractList([contractItem({ avisoPrevioDias: 1 })]));
    renderAt("/contratos");

    expect((await rowOf("CT-SEED-01")).getByText("1 dia")).toBeVisible();
  });

  it("shows the tags that apply to each contract", async () => {
    answerContracts(() =>
      contractList([
        contractItem({
          numero: "CT-TAGS",
          temAditivo: true,
          renovacaoAutomatica: true,
          antecedenciaAvisoDias: 60,
        }),
        contractItem({
          id: "30000000-0000-4000-8000-000000000009",
          numero: "CT-PLAIN",
        }),
      ]),
    );
    renderAt("/contratos");

    const tagged = await rowOf("CT-TAGS");
    expect(tagged.getByText("com aditivo")).toBeVisible();
    expect(tagged.getByText("renov. automática")).toBeVisible();
    expect(tagged.getByText("avisa 60 dias antes")).toBeVisible();
    const plain = await rowOf("CT-PLAIN");
    expect(plain.queryByText("com aditivo")).not.toBeInTheDocument();
    expect(plain.queryByText("renov. automática")).not.toBeInTheDocument();
    expect(plain.queryByText(/^avisa /)).not.toBeInTheDocument();
  });

  it("shows each status from the server with its blocking text", async () => {
    renderAt("/contratos");

    const expired = await rowOf("CT-SEED-04");
    expect(expired.getByText("Vencido")).toBeVisible();
    expect(
      expired.getByText("Contrato vencido: o cliente fica bloqueado no ERP."),
    ).toBeVisible();
    const late = await rowOf("CT-SEED-03");
    expect(late.getByText("Prazo de aviso vencido")).toBeVisible();
    expect(
      late.getByText("Ao vencer, o cliente fica bloqueado no ERP."),
    ).toBeVisible();
    const notify = await rowOf("CT-SEED-02");
    expect(notify.getByText("Avisar até 19/12/2026")).toBeVisible();
    expect(
      notify.getByText("Ao vencer, o cliente fica bloqueado no ERP."),
    ).toBeVisible();
    const onTime = await rowOf("CT-SEED-01");
    expect(onTime.getByText("Em dia")).toBeVisible();
    expect(onTime.queryByText(/bloqueado no ERP/)).not.toBeInTheDocument();
  });

  it("trusts the server's status over the dates", async () => {
    answerContracts(() =>
      contractList([
        contractItem({ dataLimiteAviso: "2026-12-14", diasAteDataLimite: 5 }),
      ]),
    );
    renderAt("/contratos");

    expect((await rowOf("CT-SEED-01")).getByText("Em dia")).toBeVisible();
  });

  it("shows the legend and the way to register a contract", async () => {
    const router = renderAt("/contratos");

    expect(
      await screen.findByText(
        "Situações: Em dia (a data limite ainda está longe) · Avisar até [data] (faltam 30 dias ou menos, ou a antecedência definida no contrato) · Prazo de aviso vencido (data limite passou, vigência não terminou) · Vencido (vigência terminou).",
      ),
    ).toBeVisible();
    await userEvent
      .setup({ delay: null })
      .click(
        screen.getByRole("link", { name: "+ Cadastrar contrato pela triagem" }),
      );

    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/triagem");
    });
  });

  describe("status filter", () => {
    it("offers every status with the server's counts", async () => {
      answerContracts(() =>
        contractList([
          ...seedContracts,
          contractItem({
            id: "30000000-0000-4000-8000-000000000005",
            numero: "CT-SEED-05",
            situacao: "AVISAR",
          }),
        ]),
      );
      renderAt("/contratos");

      await findTable();
      expect(
        within(filter())
          .getAllByRole("option")
          .map((option) => option.textContent),
      ).toEqual([
        "Todas (5)",
        "Em dia (1)",
        "Avisar (2)",
        "Prazo de aviso vencido (1)",
        "Vencido (1)",
      ]);
      expect(filter()).toHaveDisplayValue("Todas (5)");
    });

    it("shows only the chosen status and keeps it in the address", async () => {
      answerContracts(() =>
        contractList([
          ...seedContracts,
          contractItem({
            id: "30000000-0000-4000-8000-000000000005",
            numero: "CT-SEED-05",
            situacao: "AVISAR",
          }),
        ]),
      );
      const router = renderAt("/contratos?pagina=1");
      await findTable();

      await userEvent
        .setup({ delay: null })
        .selectOptions(filter(), "Avisar (2)");

      await waitFor(() => {
        expect(address(router)).toBe("/contratos?situacao=AVISAR");
      });
      expect(await numbersInTable()).toEqual(["CT-SEED-02", "CT-SEED-05"]);
      expect(listAsked).toBe(1);
    });

    it("reads the status from the address", async () => {
      renderAt("/contratos?situacao=VENCIDO");

      await waitFor(async () => {
        expect(await numbersInTable()).toEqual(["CT-SEED-04"]);
      });
      expect(filter()).toHaveDisplayValue("Vencido (1)");
    });

    it("shows every contract for an unknown status", async () => {
      renderAt("/contratos?situacao=OUTRA");

      await waitFor(async () => {
        expect(await numbersInTable()).toHaveLength(4);
      });
      expect(filter()).toHaveDisplayValue("Todas (4)");
    });

    it("says when no contract has the chosen status", async () => {
      answerContracts(() => contractList([contractItem()]));
      renderAt("/contratos?situacao=VENCIDO");

      expect(
        await screen.findByText("Nenhum contrato nesta situação."),
      ).toBeVisible();
    });
  });

  describe("pages", () => {
    it("shows 25 contracts and moves the focus to the new page", async () => {
      answerContracts(() => contractList(manyContracts(30)));
      const router = renderAt("/contratos");
      expect(await numbersInTable()).toHaveLength(25);

      await userEvent
        .setup({ delay: null })
        .click(screen.getByRole("link", { name: "Próxima" }));

      await waitFor(() => {
        expect(address(router)).toBe("/contratos?pagina=2");
      });
      expect(await numbersInTable()).toEqual([
        "CT-026",
        "CT-027",
        "CT-028",
        "CT-029",
        "CT-030",
      ]);
      expect(screen.getByText("Página 2 de 2.")).toHaveFocus();
    });

    it("shows the first page for an invalid page", async () => {
      answerContracts(() => contractList(manyContracts(30)));
      renderAt("/contratos?pagina=abc");

      expect((await numbersInTable())[0]).toBe("CT-001");
    });

    it("moves a page past the last to the last", async () => {
      answerContracts(() => contractList(manyContracts(30)));
      const router = renderAt("/contratos?pagina=9");

      await waitFor(() => {
        expect(address(router)).toBe("/contratos?pagina=2");
      });
      expect((await numbersInTable())[0]).toBe("CT-026");
    });

    it("goes back to the first page when the filter changes", async () => {
      answerContracts(() =>
        contractList(
          manyContracts(30).map((contract, index) =>
            index === 27 ? { ...contract, situacao: "AVISAR" } : contract,
          ),
        ),
      );
      const router = renderAt("/contratos?pagina=2");
      await findTable();

      await userEvent
        .setup({ delay: null })
        .selectOptions(filter(), "Avisar (1)");

      await waitFor(() => {
        expect(address(router)).toBe("/contratos?situacao=AVISAR");
      });
      expect(await numbersInTable()).toEqual(["CT-028"]);
    });
  });

  describe("states", () => {
    it("shows loading, then the error, then the contracts after a retry", async () => {
      let fail = true;
      answerContracts(async () => {
        await delay(50);
        return fail ? failure() : HttpResponse.json(contractList());
      });
      renderAt("/contratos");

      expect(
        await screen.findByText("Carregando contratos…"),
      ).toBeInTheDocument();
      expect(
        await screen.findByText(
          "Não foi possível carregar os contratos. Tente de novo.",
        ),
      ).toBeVisible();
      fail = false;
      await userEvent
        .setup({ delay: null })
        .click(screen.getByRole("button", { name: "Tentar de novo" }));

      expect(await numbersInTable()).toHaveLength(4);
    });

    it("says when there is no contract", async () => {
      answerContracts(() => contractList([]));
      renderAt("/contratos");

      expect(
        await screen.findByText("Nenhum contrato cadastrado."),
      ).toBeVisible();
    });

    it("refuses a list in another shape", async () => {
      answerContracts(() =>
        HttpResponse.json({
          ...contractList(),
          contratos: [{ ...contractItem(), situacao: "BLOQUEADO" }],
        }),
      );
      renderAt("/contratos");

      expect(
        await screen.findByText(
          "Não foi possível carregar os contratos. Tente de novo.",
        ),
      ).toBeVisible();
    });
  });

  describe("access", () => {
    it.each(["VENDEDOR", "FINANCEIRO", "ADMINISTRADOR"] as const)(
      "denies the page to %s without asking for the contracts",
      async (role) => {
        renderAt("/contratos", role);

        expect(
          await screen.findByText("Você não tem acesso a esta página"),
        ).toBeInTheDocument();
        expect(listAsked).toBe(0);
      },
    );

    it("opens the page from the manager's menu", async () => {
      const router = renderAt("/painel");

      const menu = await screen.findByRole("navigation");
      await userEvent
        .setup({ delay: null })
        .click(within(menu).getByRole("link", { name: "Contratos e avisos" }));

      expect(
        await screen.findByRole("heading", {
          level: 1,
          name: "Contratos de fornecimento",
        }),
      ).toBeVisible();
      expect(router.state.location.pathname).toBe("/contratos");
    });
  });

  describe("saving from the review", () => {
    it("shows the new contract with the deadline the server computed", async () => {
      let saved = false;
      const createdItem = contractItem({
        id: "30000000-0000-4000-8000-0000000000aa",
        numero: "CT-EX-01",
        cliente: CLIENT_C9001,
        inicio: "2026-01-15",
        fim: "2027-01-14",
        dataLimiteAviso: "2026-12-15",
        situacao: "AVISAR",
        diasAteDataLimite: 6,
      });
      answerContracts(() =>
        contractList(
          saved
            ? [
                ...seedContracts.slice(0, 2),
                createdItem,
                ...seedContracts.slice(2),
              ]
            : seedContracts,
        ),
      );
      server.use(
        http.get(`${API}/clientes`, () => HttpResponse.json(clientPage())),
        http.post(`${API}/contratos`, () => {
          saved = true;
          return HttpResponse.json(
            contractDetail({ ...createdItem, arquivo: "CT-EX-01.pdf" }),
            { status: 201 },
          );
        }),
      );
      const router = renderAt("/conferir-contrato");

      await userEvent.setup({ delay: null }).click(
        await screen.findByRole("button", {
          name: "Confirmar e salvar contrato",
        }),
      );

      const row = await rowOf("CT-EX-01");
      expect(row.getByText("Avisar até 15/12/2026")).toBeVisible();
      expect(router.state.location.pathname).toBe("/contratos");
    });
  });
});

// E03: who handled each notice, below the list.
describe("contracts page: handled notices", () => {
  const handledSeed = seedContracts.map((contract) =>
    contract.numero === "CT-SEED-02"
      ? {
          ...contract,
          avisoTratadoEm: "2026-12-10T13:00:00.000Z",
          avisoTratadoPorNome: "Fernanda Cavalcanti",
        }
      : contract,
  );

  async function handledBlock() {
    return within(
      await screen.findByRole("region", { name: "Avisos tratados" }),
    );
  }

  it("shows who handled each notice and when", async () => {
    answerContracts(() => contractList(handledSeed));
    renderAt("/contratos");

    expect(
      (await handledBlock()).getByText(
        "Contrato CT-SEED-02: tratado por Fernanda Cavalcanti em 10/12/2026",
      ),
    ).toBeVisible();
  });

  it("shows the day in Recife", async () => {
    answerContracts(() =>
      contractList([
        contractItem({
          avisoTratadoEm: "2026-12-11T01:30:00.000Z",
          avisoTratadoPorNome: "Fernanda Cavalcanti",
        }),
      ]),
    );
    renderAt("/contratos");

    expect(
      (await handledBlock()).getByText(
        "Contrato CT-SEED-01: tratado por Fernanda Cavalcanti em 10/12/2026",
      ),
    ).toBeVisible();
  });

  it("shows no block without handled notices", async () => {
    renderAt("/contratos");

    await findTable();
    expect(
      screen.queryByRole("region", { name: "Avisos tratados" }),
    ).not.toBeInTheDocument();
  });

  it("reads a time with more than three fractional digits", async () => {
    answerContracts(() =>
      contractList([
        contractItem({
          avisoTratadoEm: "2026-12-10T13:00:00.123456Z",
          avisoTratadoPorNome: "Fernanda Cavalcanti",
        }),
      ]),
    );
    renderAt("/contratos");

    expect(
      (await handledBlock()).getByText(
        /tratado por Fernanda Cavalcanti em 10\/12\/2026/,
      ),
    ).toBeVisible();
  });

  it("keeps every handled notice whatever the status filter", async () => {
    answerContracts(() => contractList(handledSeed));
    renderAt("/contratos?situacao=EM_DIA");

    expect(
      (await handledBlock()).getByText(/Contrato CT-SEED-02: tratado por/),
    ).toBeVisible();
  });
});
