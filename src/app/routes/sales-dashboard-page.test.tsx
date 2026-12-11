import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { delay, http, HttpResponse } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createAuthApiClient } from "@/features/auth/api/auth-api-client";
import { AuthApiClientProvider } from "@/features/auth/components/auth-api-client-provider";
import {
  DELTA_ID,
  SERVER_DATE,
  contractList,
  deltaProfile,
  overdueClient,
  overdueList,
  weeklySummary,
} from "@/features/dashboard/__tests__/dashboard-test-data";
import type {
  OverdueClientList,
  WeeklySummary,
} from "@/features/dashboard/types/dashboard";
import type { ContractList } from "@/shared/lib/contract-list";
import { env } from "@/shared/lib/env/env";
import type { Notices } from "@/shared/lib/notices";
import { server } from "@/shared/testing/msw/server";
import {
  noticeContract,
  noticesList,
} from "@/shared/testing/notices-test-data";

import { routes } from "../router";

const API = env.VITE_API_URL;

type Role = "GERENTE" | "FINANCEIRO";

const NAMES: Record<Role, string> = {
  GERENTE: "Fernanda Cavalcanti",
  FINANCEIRO: "Sérgio Barros",
};

let weekAsked: Record<string, string>[] = [];
let overdueAsked: Record<string, string>[] = [];
let noticesAsked = 0;
let profileAsked = 0;

function json(body: unknown, status = 200) {
  return HttpResponse.json(body as Record<string, unknown>, {
    status,
    headers: { Date: SERVER_DATE },
  });
}

function failure() {
  return json(
    { title: "Internal Server Error", status: 500, detail: "Failed." },
    500,
  );
}

function answerWeek(
  answer: (data: string | null) => WeeklySummary | Response = (data) =>
    weeklySummary({}, data ?? "2026-12-08"),
) {
  server.use(
    http.get(`${API}/painel/semana`, ({ request }) => {
      const query = new URL(request.url).searchParams;
      weekAsked.push(Object.fromEntries(query));
      const result = answer(query.get("data"));
      return result instanceof Response ? result : json(result);
    }),
  );
}

function answerOverdue(
  answer: (vendedor: string | null) => OverdueClientList | Response = (
    vendedor,
  ) =>
    overdueList(
      overdueList().itens.filter(
        (item) => vendedor === null || item.codigoVendedor === vendedor,
      ),
    ),
) {
  server.use(
    http.get(`${API}/painel/clientes-em-atraso`, ({ request }) => {
      const query = new URL(request.url).searchParams;
      overdueAsked.push(Object.fromEntries(query));
      const result = answer(query.get("vendedor"));
      return result instanceof Response ? result : json(result);
    }),
  );
}

function answerContracts(
  answer: () => ContractList | Response = () => contractList(),
) {
  server.use(
    http.get(`${API}/contratos`, () => {
      const result = answer();
      return result instanceof Response ? result : json(result);
    }),
  );
}

function answerNotices(answer: () => Notices | Response = () => noticesList()) {
  server.use(
    http.get(`${API}/avisos`, () => {
      noticesAsked += 1;
      const result = answer();
      return result instanceof Response ? result : json(result);
    }),
  );
}

function answerProfile(answer: () => unknown = () => deltaProfile) {
  server.use(
    http.get(`${API}/clientes/${DELTA_ID}`, () => {
      profileAsked += 1;
      const result = answer();
      return result instanceof Response ? result : json(result);
    }),
  );
}

beforeEach(() => {
  weekAsked = [];
  overdueAsked = [];
  noticesAsked = 0;
  profileAsked = 0;
  answerWeek();
  answerNotices();
  answerOverdue();
  answerContracts();
  answerProfile();
});

afterEach(() => {
  vi.useRealTimers();
});

function renderAt(path: string, role: Role = "GERENTE") {
  server.use(
    http.get(`${API}/auth/me`, () =>
      json({
        id: "3f1c2a4e-8b7d-4c6a-9e2f-1a2b3c4d5e6f",
        nome: NAMES[role],
        papel: role,
      }),
    ),
  );
  const router = createMemoryRouter(routes, { initialEntries: [path] });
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

async function findRegion(name: string) {
  return within(await screen.findByRole("region", { name }));
}

async function findOverdueTable() {
  return within(
    await screen.findByRole("table", { name: "Clientes em atraso" }),
  );
}

describe("sales dashboard: page", () => {
  it.each(["GERENTE", "FINANCEIRO"] as const)(
    "opens for %s with the title, the sync time and the week tab",
    async (role) => {
      renderAt("/painel", role);

      expect(
        await screen.findByRole("heading", {
          level: 1,
          name: "Painel do comercial",
        }),
      ).toBeVisible();
      expect(
        await screen.findByText("Títulos sincronizados em 08/12/2026 10:00"),
      ).toBeVisible();
      expect(
        screen.getByRole("tab", { name: "Semana", selected: true }),
      ).toBeVisible();
      expect(
        screen.getByRole("tab", {
          name: "Clientes em atraso",
          selected: false,
        }),
      ).toBeVisible();
      expect(
        screen.queryByRole("tab", { name: "Evolução mensal" }),
      ).not.toBeInTheDocument();
    },
  );

  it("selects the overdue tab from the address", async () => {
    renderAt("/painel?aba=atraso");

    expect(
      await screen.findByRole("tab", {
        name: "Clientes em atraso",
        selected: true,
      }),
    ).toBeVisible();
    expect(await findOverdueTable()).toBeTruthy();
  });

  it("keeps the chosen tab in the address", async () => {
    const user = userEvent.setup();
    const router = renderAt("/painel");

    await user.click(
      await screen.findByRole("tab", { name: "Clientes em atraso" }),
    );

    await waitFor(() => expect(address(router)).toBe("/painel?aba=atraso"));
  });

  it("says when the receivables were never synchronized", async () => {
    answerWeek(() =>
      weeklySummary({ ultimaSincronizacao: { titulosEm: null } }),
    );
    renderAt("/painel");

    expect(
      await screen.findByText("Títulos ainda não sincronizados."),
    ).toBeVisible();
  });
});

describe("sales dashboard: week navigation", () => {
  it("asks for the current week and disables the next week", async () => {
    renderAt("/painel");

    expect(
      await screen.findByRole("heading", {
        name: "Semana de 07/12 a 13/12 (semana atual, até hoje)",
      }),
    ).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Próxima semana" }),
    ).toBeDisabled();
    expect(weekAsked).toEqual([{}]);
  });

  it("goes back two weeks and keeps the week in the address", async () => {
    const user = userEvent.setup();
    const router = renderAt("/painel");
    const previous = await screen.findByRole("button", {
      name: "Semana anterior",
    });

    await user.click(previous);
    await screen.findByRole("heading", { name: "Semana de 30/11 a 06/12" });
    await user.click(screen.getByRole("button", { name: "Semana anterior" }));

    expect(
      await screen.findByRole("heading", { name: "Semana de 23/11 a 29/11" }),
    ).toBeVisible();
    expect(address(router)).toBe("/painel?data=2026-11-23");
    expect(weekAsked.at(-1)).toEqual({ data: "2026-11-23" });
    expect(
      screen.getByRole("button", { name: "Próxima semana" }),
    ).toBeEnabled();
  });

  it("keeps the navigation and the focus while the earlier weeks load", async () => {
    const user = userEvent.setup();
    server.use(
      http.get(`${API}/painel/semana`, async ({ request }) => {
        const query = new URL(request.url).searchParams;
        weekAsked.push(Object.fromEntries(query));
        if (query.get("data") !== null) {
          await delay("infinite");
        }
        return json(weeklySummary());
      }),
    );
    const router = renderAt("/painel");
    const previous = await screen.findByRole("button", {
      name: "Semana anterior",
    });

    await user.click(previous);
    await user.click(previous);

    expect(address(router)).toBe("/painel?data=2026-11-23");
    expect(
      screen.getByRole("heading", { name: "Semana de 23/11 a 29/11" }),
    ).toBeVisible();
    expect(previous).toBeInTheDocument();
    expect(previous).toHaveFocus();
    expect(
      screen.getByRole("button", { name: "Próxima semana" }),
    ).toBeEnabled();
    const sales = screen.getByRole("region", { name: "Vendas da semana" });
    expect(sales.closest("[aria-busy='true']")).not.toBeNull();
  });

  it("shows the error of a past week under the navigation", async () => {
    const user = userEvent.setup();
    answerWeek((data) => (data === null ? weeklySummary() : failure()));
    renderAt("/painel");

    await user.click(
      await screen.findByRole("button", { name: "Semana anterior" }),
    );

    expect(
      await screen.findByText("Não foi possível carregar a semana."),
    ).toBeVisible();
    expect(
      screen.getByRole("heading", { name: "Semana de 30/11 a 06/12" }),
    ).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Próxima semana" }),
    ).toBeEnabled();
  });

  it.each(["2026-13-01", "2026-02-30", "2030-01-07"])(
    "shows the current week for the date %s, impossible or after today",
    async (data) => {
      renderAt(`/painel?data=${data}`);

      expect(
        await screen.findByRole("heading", {
          name: "Semana de 07/12 a 13/12 (semana atual, até hoje)",
        }),
      ).toBeVisible();
      expect(weekAsked).toEqual([{}]);
    },
  );

  it("keeps the navigation when the current week fails", async () => {
    answerWeek(() => failure());
    renderAt("/painel");

    expect(
      await screen.findByText("Não foi possível carregar a semana."),
    ).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Semana anterior" }),
    ).toBeEnabled();
  });

  it("opens a past week from the address", async () => {
    renderAt("/painel?data=2026-11-18");

    expect(
      await screen.findByRole("heading", { name: "Semana de 16/11 a 22/11" }),
    ).toBeVisible();
    expect(weekAsked).toEqual([{ data: "2026-11-18" }]);
    expect(
      screen.getByRole("button", { name: "Próxima semana" }),
    ).toBeEnabled();
  });

  it("goes forward to the next week", async () => {
    const user = userEvent.setup();
    const router = renderAt("/painel?data=2026-11-18");

    await user.click(
      await screen.findByRole("button", { name: "Próxima semana" }),
    );

    await waitFor(() =>
      expect(address(router)).toBe("/painel?data=2026-11-23"),
    );
  });
});

describe("sales dashboard: weekly sales", () => {
  it("shows the sales of the week with the subtitle and the growth", async () => {
    renderAt("/painel");

    const sales = await findRegion("Vendas da semana");
    expect(sales.getByText("Pedidos feitos na semana")).toBeVisible();
    expect(sales.getByText("R$ 1.125,00")).toBeVisible();
    expect(sales.getByText("▲ 12,5% · R$ 125,00")).toBeVisible();
    expect(sales.getByText("alta de 12,5% · R$ 125,00")).toHaveClass("sr-only");
    expect(sales.getByText("Semana anterior: R$ 1.000,00")).toBeVisible();
    expect(
      sales.getByRole("img", {
        name: "Vendas da semana comparadas à semana anterior",
      }),
    ).toBeVisible();
  });

  it("shows a fall with the down arrow", async () => {
    answerWeek(() =>
      weeklySummary({
        vendasCentavos: 80_000,
        variacaoPercentual: -20,
      }),
    );
    renderAt("/painel");

    const sales = await findRegion("Vendas da semana");
    expect(sales.getByText("▼ 20,0% · R$ 200,00")).toBeVisible();
    expect(sales.getByText("queda de 20,0% · R$ 200,00")).toBeInTheDocument();
  });

  it("shows no arrow when the change rounds to zero", async () => {
    answerWeek(() =>
      weeklySummary({ vendasCentavos: 100_004, variacaoPercentual: 0 }),
    );
    renderAt("/painel");

    const sales = await findRegion("Vendas da semana");
    expect(sales.getByText("0,0% · R$ 0,04")).toBeVisible();
    expect(sales.getByText("sem variação, 0,0% · R$ 0,04")).toBeInTheDocument();
  });

  it("shows no arrow and no change for a fall that rounds to zero", async () => {
    answerWeek(() =>
      weeklySummary({ vendasCentavos: 99_950, variacaoPercentual: -0.05 }),
    );
    renderAt("/painel");

    const sales = await findRegion("Vendas da semana");
    expect(sales.getByText("sem variação, 0,0% · R$ 0,50")).toBeInTheDocument();
  });

  it("says there is nothing to compare without sales in the previous week", async () => {
    answerWeek(() =>
      weeklySummary({
        semanaAnterior: {
          inicio: "2026-11-30",
          fim: "2026-12-06",
          vendasCentavos: 0,
        },
        variacaoPercentual: null,
      }),
    );
    renderAt("/painel");

    expect(
      (await findRegion("Vendas da semana")).getByText(
        "Sem vendas na semana anterior para comparar.",
      ),
    ).toBeVisible();
  });

  it("says the comparison is unavailable with negative sales in the previous week", async () => {
    answerWeek(() =>
      weeklySummary({
        semanaAnterior: {
          inicio: "2026-11-30",
          fim: "2026-12-06",
          vendasCentavos: -5_000,
        },
        variacaoPercentual: null,
      }),
    );
    renderAt("/painel");

    expect(
      (await findRegion("Vendas da semana")).getByText(
        "Comparação indisponível: saldo de vendas negativo na semana anterior.",
      ),
    ).toBeVisible();
  });
});

describe("sales dashboard: today's counts", () => {
  it("shows the overdue and risk counts as of today on a past week", async () => {
    renderAt("/painel?data=2026-11-18");

    const overdue = await findRegion("Clientes em atraso");
    expect(overdue.getByText("Situação de hoje")).toBeVisible();
    expect(overdue.getByText("3 clientes")).toBeVisible();
    expect(overdue.getByText("R$ 1.200,00 vencidos")).toBeVisible();
    const risk = await findRegion("Clientes em risco alto");
    expect(risk.getByText("Situação de hoje")).toBeVisible();
    expect(risk.getByText("2 clientes")).toBeVisible();
    expect(risk.getByText("5 entre alto e médio")).toBeVisible();
    expect(risk.getByText("Calculado em 07/12/2026")).toBeVisible();
  });

  it("opens the clients at risk from the risk card", async () => {
    server.use(
      http.get(`${API}/clientes-em-risco`, () =>
        HttpResponse.json({
          calculadoEm: null,
          segmentos: [],
          vendedores: [],
          itens: [],
        }),
      ),
    );
    const router = renderAt("/painel");

    await userEvent.setup().click(
      (await findRegion("Clientes em risco alto")).getByRole("link", {
        name: "Ver lista",
      }),
    );

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Clientes em risco",
      }),
    ).toBeVisible();
    expect(address(router)).toBe("/clientes-em-risco");
  });

  it("says the risk was not calculated yet", async () => {
    answerWeek(() =>
      weeklySummary({
        clientesEmRisco: { alto: 0, medio: 0, calculadoEm: null },
      }),
    );
    renderAt("/painel");

    expect(
      (await findRegion("Clientes em risco alto")).getByText(
        "O risco ainda não foi calculado.",
      ),
    ).toBeVisible();
    expect(
      (await findRegion("Clientes em risco alto")).queryByRole("link"),
    ).not.toBeInTheDocument();
  });

  it("opens the overdue tab from the overdue card", async () => {
    const user = userEvent.setup();
    const router = renderAt("/painel?data=2026-11-18");

    await user.click(
      (await findRegion("Clientes em atraso")).getByRole("button", {
        name: "Ver lista",
      }),
    );

    expect(
      await screen.findByRole("tab", {
        name: "Clientes em atraso",
        selected: true,
      }),
    ).toBeVisible();
    expect(address(router)).toBe("/painel?data=2026-11-18&aba=atraso");
  });
});

describe("sales dashboard: sales by salesperson and by state", () => {
  it("lists each salesperson and state with the amount written", async () => {
    renderAt("/painel");

    const sellers = await findRegion("Por vendedor");
    const items = sellers.getAllByRole("listitem");
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent("Patrícia Lins");
    expect(items[0]).toHaveTextContent("R$ 800,00");
    const states = await findRegion("Por estado");
    expect(
      states
        .getAllByRole("listitem")
        .map((item) => item.textContent?.replace(/\s/g, " ")),
    ).toEqual(["PER$ 900,00", "PBR$ 225,00"]);
  });

  it("names a salesperson without a portal user by the ERP name", async () => {
    renderAt("/painel");

    const carlos = (await findRegion("Por vendedor")).getAllByRole(
      "listitem",
    )[1] as HTMLElement;
    expect(within(carlos).getByText("Carlos Souza")).toBeVisible();
    expect(within(carlos).getByText("Sem vendedor ativo")).toBeVisible();
  });

  it("draws an empty bar for a negative amount", async () => {
    answerWeek(() =>
      weeklySummary({
        porUf: [
          { uf: "PE", vendasCentavos: 90_000 },
          { uf: "BA", vendasCentavos: -2_000 },
        ],
      }),
    );
    renderAt("/painel");

    const [pe, ba] = (await findRegion("Por estado")).getAllByRole("listitem");
    expect(ba).toHaveTextContent("-R$ 20,00");
    expect(ba?.querySelector("[data-bar]")).toHaveStyle({ width: "0%" });
    expect(pe?.querySelector("[data-bar]")).toHaveStyle({ width: "100%" });
  });

  it("says when the week has no sales", async () => {
    answerWeek(() =>
      weeklySummary({
        vendasCentavos: 0,
        porVendedor: [],
        porUf: [],
      }),
    );
    renderAt("/painel");

    expect(
      (await findRegion("Por vendedor")).getByText(
        "Nenhuma venda nesta semana.",
      ),
    ).toBeVisible();
    expect(
      (await findRegion("Por estado")).getByText("Nenhuma venda nesta semana."),
    ).toBeVisible();
  });
});

describe("sales dashboard: overdue clients", () => {
  it("lists the clients in the server's order with every column", async () => {
    renderAt("/painel?aba=atraso");

    const table = await findOverdueTable();
    expect(
      table.getAllByRole("columnheader").map((header) => header.textContent),
    ).toEqual(["Cliente", "Vendedor", "Valor vencido", "Maior atraso"]);
    const [first, second] = table.getAllByRole("row").slice(1);
    expect(first).toHaveTextContent("Delta Construções Ltda");
    expect(first).toHaveTextContent("C9104");
    expect(first).toHaveTextContent("Carlos Souza");
    expect(first).toHaveTextContent("Sem vendedor ativo");
    expect(first).toHaveTextContent("R$ 500,00");
    expect(first).toHaveTextContent("30 dias");
    expect(second).toHaveTextContent("Alfa Materiais Ltda");
    expect(second).toHaveTextContent("1 dia");
    expect(overdueAsked).toEqual([{}]);
  });

  it("filters by a salesperson with an accented name", async () => {
    const user = userEvent.setup();
    const router = renderAt("/painel?aba=atraso");
    const select = await screen.findByRole("combobox", { name: "Vendedor" });
    await waitFor(() =>
      expect(
        within(select)
          .getAllByRole("option")
          .map((option) => option.textContent),
      ).toEqual(["Todas as carteiras", "Carlos Souza", "Patrícia Lins"]),
    );

    await user.selectOptions(select, "Patrícia Lins");

    await waitFor(() =>
      expect(address(router)).toBe(
        "/painel?aba=atraso&vendedor=Patr%C3%ADcia+Lins",
      ),
    );
    await waitFor(() =>
      expect(overdueAsked).toContainEqual({ vendedor: "Patrícia Lins" }),
    );
    const table = await findOverdueTable();
    await waitFor(() => expect(table.getAllByRole("row")).toHaveLength(2));
    expect(table.getByText("Alfa Materiais Ltda")).toBeVisible();
  });

  it("goes back to the first page when the filter changes", async () => {
    const user = userEvent.setup();
    answerOverdue((vendedor) =>
      overdueList(
        Array.from({ length: 30 }, (_, index) =>
          overdueClient({
            cliente: {
              id: `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`,
              codigoErp: `C${String(9200 + index)}`,
              razaoSocial: `Cliente ${String(index + 1)}`,
            },
            codigoVendedor: index % 2 ? "Patrícia Lins" : "Carlos Souza",
          }),
        ).filter(
          (item) => vendedor === null || item.codigoVendedor === vendedor,
        ),
      ),
    );
    const router = renderAt("/painel?aba=atraso&pagina=2");
    const select = await screen.findByRole("combobox", { name: "Vendedor" });
    await waitFor(() =>
      expect(within(select).getAllByRole("option")).toHaveLength(3),
    );

    await user.selectOptions(select, "Carlos Souza");

    await waitFor(() =>
      expect(address(router)).toBe("/painel?aba=atraso&vendedor=Carlos+Souza"),
    );
  });

  it("shows 25 clients per page with the page in the address", async () => {
    answerOverdue(() =>
      overdueList(
        Array.from({ length: 30 }, (_, index) =>
          overdueClient({
            cliente: {
              id: `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`,
              codigoErp: `C${String(9200 + index)}`,
              razaoSocial: `Cliente ${String(index + 1)}`,
            },
          }),
        ),
      ),
    );
    renderAt("/painel?aba=atraso&pagina=2");

    const table = await findOverdueTable();
    expect(table.getAllByRole("row").slice(1)).toHaveLength(5);
    expect(table.getByText("Cliente 26")).toBeVisible();
    expect(screen.getByRole("link", { name: "Página 1" })).toHaveAttribute(
      "href",
      "/painel?aba=atraso",
    );
  });

  it("says when no client is overdue", async () => {
    answerOverdue(() => overdueList([]));
    renderAt("/painel?aba=atraso");

    expect(await screen.findByText("Nenhum cliente em atraso.")).toBeVisible();
  });

  it("says when the chosen portfolio has no overdue client", async () => {
    answerOverdue((vendedor) =>
      vendedor === null ? overdueList() : overdueList([]),
    );
    renderAt("/painel?aba=atraso&vendedor=Renata+Alves");

    expect(
      await screen.findByText("Nenhum cliente em atraso nesta carteira."),
    ).toBeVisible();
  });

  it("shows an error with a retry when the list fails", async () => {
    const user = userEvent.setup();
    answerOverdue(() => failure());
    renderAt("/painel?aba=atraso");

    const retry = await screen.findByRole("button", { name: "Tentar de novo" });
    expect(
      screen.getByText("Não foi possível carregar os clientes em atraso."),
    ).toBeVisible();
    answerOverdue();
    await user.click(retry);

    expect(await findOverdueTable()).toBeTruthy();
  });
});

describe("sales dashboard: overdue receivables of a client", () => {
  it("opens the receivables under the client, asking only then", async () => {
    const user = userEvent.setup();
    renderAt("/painel?aba=atraso");
    const table = await findOverdueTable();
    const toggle = table.getByRole("button", {
      name: "Delta Construções Ltda",
    });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(profileAsked).toBe(0);

    await user.click(toggle);

    expect(toggle).toHaveAttribute("aria-expanded", "true");
    const receivables = within(
      await table.findByRole("table", {
        name: "Títulos vencidos de Delta Construções Ltda",
      }),
    );
    const rows = receivables.getAllByRole("row").slice(1);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveTextContent("NF-1201/1");
    expect(rows[0]).toHaveTextContent("08/11/2026");
    expect(rows[0]).toHaveTextContent("30 dias");
    expect(rows[0]).toHaveTextContent("R$ 300,00");
    expect(profileAsked).toBe(1);
  });

  it("shows an error with a retry when the receivables fail", async () => {
    const user = userEvent.setup();
    answerProfile(() => failure());
    renderAt("/painel?aba=atraso");

    const table = await findOverdueTable();
    await user.click(
      table.getByRole("button", { name: "Delta Construções Ltda" }),
    );

    expect(
      await table.findByText("Não foi possível carregar os títulos vencidos."),
    ).toBeVisible();
    expect(table.getByRole("button", { name: "Tentar de novo" })).toBeVisible();
  });
});

// E03: the notices come from GET /avisos, with the waiting orders and
// "Marcar como tratado".
describe("sales dashboard: notices", () => {
  let handled: string[] = [];

  function answerHandled(answer: () => Response = () => json({ id: "ok" })) {
    handled = [];
    server.use(
      http.post(`${API}/contratos/:id/aviso-tratado`, ({ params }) => {
        handled.push(String(params.id));
        return answer();
      }),
    );
  }

  function conflict(codigo: string) {
    return json(
      {
        type: "https://distrilux.dev/problems/notice",
        title: "Conflict",
        status: 409,
        detail: "Refused.",
        instance: "/contratos/x/aviso-tratado",
        requestId: "test",
        codigo,
      },
      409,
    );
  }

  it("shows the contracts and the orders that need action to the manager", async () => {
    renderAt("/painel");

    const notices = await findRegion("Avisos");
    expect(
      notices.getByRole("heading", { name: "3 avisos pedem ação" }),
    ).toBeVisible();
    const items = notices.getAllByRole("listitem");
    expect(items).toHaveLength(3);
    expect(items[0]).toHaveTextContent("Alfa Materiais Ltda");
    expect(items[0]).toHaveTextContent(
      "Contrato CT-2026-014 · Prazo de aviso vencido em 02/12/2026",
    );
    expect(items[1]).toHaveTextContent(
      "Contrato CT-2026-020 · Avisar até 20/12/2026",
    );
    expect(
      notices.getAllByText("Ao vencer, o cliente fica bloqueado no ERP."),
    ).toHaveLength(2);
    expect(
      notices.getAllByRole("button", { name: /Marcar como tratado/ }),
    ).toHaveLength(2);
    const order = within(items[2] as HTMLElement);
    expect(
      order.getByText("Aguardando financeiro há mais de 1 dia útil"),
    ).toBeVisible();
    expect(order.getByText("Delta Construções Ltda")).toBeVisible();
    expect(order.getByText("Vendedor: Patrícia Lins")).toBeVisible();
    expect(order.getByText("R$ 1.234,56")).toBeVisible();
    expect(order.getByRole("link", { name: /Abrir/ })).toHaveAttribute(
      "href",
      "/pedidos/019a0000-0000-7000-8000-000000000301",
    );
  });

  it("reads each action with its contract or order", async () => {
    renderAt("/painel");
    const notices = await findRegion("Avisos");

    expect(
      notices.getByRole("button", {
        name: "Marcar como tratado o aviso do contrato CT-2026-014",
      }),
    ).toBeVisible();
    expect(
      notices.getByRole("link", { name: "Abrir o pedido 1042" }),
    ).toBeVisible();
  });

  it("uses the singular for one notice", async () => {
    answerNotices(() => noticesList([noticeContract()], []));
    renderAt("/painel");

    expect(
      (await findRegion("Avisos")).getByRole("heading", {
        name: "1 aviso pede ação",
      }),
    ).toBeVisible();
  });

  it("marks a notice as handled after the confirmation and reads the notices again", async () => {
    const user = userEvent.setup();
    answerHandled();
    renderAt("/painel");
    const notices = await findRegion("Avisos");

    await user.click(
      notices.getAllByRole("button", {
        name: /Marcar como tratado/,
      })[0] as HTMLElement,
    );
    expect(
      notices.getByText("Marcar o aviso do contrato CT-2026-014 como tratado?"),
    ).toBeVisible();
    expect(handled).toEqual([]);
    answerNotices(() => noticesList([noticesList().contratos[1]!], []));
    await user.click(notices.getByRole("button", { name: "Confirmar" }));

    await waitFor(() =>
      expect(
        notices.getByRole("heading", { name: "1 aviso pede ação" }),
      ).toBeVisible(),
    );
    expect(handled).toEqual(["019a0000-0000-7000-8000-000000000201"]);
    expect(notices.queryByText(/CT-2026-014/)).not.toBeInTheDocument();
  });

  it("closes the question on Cancelar and sends nothing", async () => {
    const user = userEvent.setup();
    answerHandled();
    renderAt("/painel");
    const notices = await findRegion("Avisos");

    await user.click(
      notices.getAllByRole("button", {
        name: /Marcar como tratado/,
      })[0] as HTMLElement,
    );
    await user.click(notices.getByRole("button", { name: "Cancelar" }));

    expect(notices.queryByText(/como tratado\?/)).not.toBeInTheDocument();
    expect(
      notices.getByText(
        "Contrato CT-2026-014 · Prazo de aviso vencido em 02/12/2026",
      ),
    ).toBeVisible();
    expect(handled).toEqual([]);
  });

  it.each([
    ["AVISO_JA_TRATADO", "Este aviso já foi tratado."],
    ["CONTRATO_SEM_AVISO", "Este contrato não tem mais aviso para tratar."],
  ])(
    "answers %s with its message and reads the notices again",
    async (codigo, message) => {
      const user = userEvent.setup();
      answerHandled(() => conflict(codigo));
      renderAt("/painel");
      const notices = await findRegion("Avisos");
      await waitFor(() => expect(noticesAsked).toBe(1));

      await user.click(
        notices.getAllByRole("button", {
          name: /Marcar como tratado/,
        })[0] as HTMLElement,
      );
      await user.click(notices.getByRole("button", { name: "Confirmar" }));

      expect(await screen.findByText(message)).toBeVisible();
      await waitFor(() => expect(noticesAsked).toBeGreaterThan(1));
    },
  );

  it("keeps the message when the last notice was already handled", async () => {
    const user = userEvent.setup();
    answerHandled(() => conflict("AVISO_JA_TRATADO"));
    answerNotices(() => noticesList([noticesList().contratos[0]!], []));
    renderAt("/painel");
    const notices = await findRegion("Avisos");

    await user.click(
      notices.getByRole("button", { name: /Marcar como tratado/ }),
    );
    answerNotices(() => noticesList([], []));
    await user.click(notices.getByRole("button", { name: "Confirmar" }));

    await waitFor(() => expect(noticesAsked).toBeGreaterThan(1));
    expect(await screen.findByText("Este aviso já foi tratado.")).toBeVisible();
  });

  it("clears the failure and returns the focus on Cancelar", async () => {
    const user = userEvent.setup();
    answerHandled(() => failure());
    renderAt("/painel");
    const notices = await findRegion("Avisos");
    const mark = notices.getAllByRole("button", {
      name: /Marcar como tratado/,
    })[0] as HTMLElement;

    await user.click(mark);
    await user.click(notices.getByRole("button", { name: "Confirmar" }));
    await screen.findByText(
      "Não foi possível marcar o aviso como tratado. Tente de novo.",
    );
    await user.click(notices.getByRole("button", { name: "Cancelar" }));

    expect(
      screen.queryByText(
        "Não foi possível marcar o aviso como tratado. Tente de novo.",
      ),
    ).not.toBeInTheDocument();
    expect(
      notices.getAllByRole("button", { name: /Marcar como tratado/ })[0],
    ).toHaveFocus();
  });

  it("shows the waiting order with the status chip", async () => {
    renderAt("/painel");
    const notices = await findRegion("Avisos");

    const chip = notices.getByText(
      "Aguardando financeiro há mais de 1 dia útil",
    );
    expect(chip.closest("[data-appearance]")).toHaveAttribute(
      "data-appearance",
      "outline",
    );
  });

  it("keeps the contract and asks to try again on any other failure", async () => {
    const user = userEvent.setup();
    answerHandled(() => failure());
    renderAt("/painel");
    const notices = await findRegion("Avisos");

    await user.click(
      notices.getAllByRole("button", {
        name: /Marcar como tratado/,
      })[0] as HTMLElement,
    );
    await user.click(notices.getByRole("button", { name: "Confirmar" }));

    expect(
      await screen.findByText(
        "Não foi possível marcar o aviso como tratado. Tente de novo.",
      ),
    ).toBeVisible();
    expect(
      notices.getByText(
        "Contrato CT-2026-014 · Prazo de aviso vencido em 02/12/2026",
      ),
    ).toBeVisible();
  });

  it("shows no box without notices", async () => {
    answerNotices(() => noticesList([], []));
    renderAt("/painel");

    await screen.findByRole("region", { name: "Vendas da semana" });
    await waitFor(() => expect(noticesAsked).toBeGreaterThan(0));
    expect(
      screen.queryByRole("region", { name: "Avisos" }),
    ).not.toBeInTheDocument();
  });

  it("shows no box to finance and does not ask for the notices", async () => {
    renderAt("/painel", "FINANCEIRO");

    await screen.findByRole("region", { name: "Vendas da semana" });
    expect(
      screen.queryByRole("region", { name: "Avisos" }),
    ).not.toBeInTheDocument();
    expect(noticesAsked).toBe(0);
  });
});

describe("sales dashboard: loading, errors and refresh", () => {
  it("shows the week error with a retry and keeps the notices", async () => {
    const user = userEvent.setup();
    answerWeek(() => failure());
    renderAt("/painel");

    expect(
      await screen.findByText("Não foi possível carregar a semana."),
    ).toBeVisible();
    expect(await findRegion("Avisos")).toBeTruthy();
    answerWeek();
    await user.click(screen.getByRole("button", { name: "Tentar de novo" }));

    expect(await findRegion("Vendas da semana")).toBeTruthy();
  });

  it("shows the notices error with a retry", async () => {
    answerNotices(() => failure());
    renderAt("/painel");

    expect(
      await screen.findByText("Não foi possível carregar os avisos."),
    ).toBeVisible();
    expect(await findRegion("Vendas da semana")).toBeTruthy();
  });

  it("shows a loading state while the week loads", async () => {
    server.use(
      http.get(`${API}/painel/semana`, async () => {
        await delay("infinite");
        return json(weeklySummary());
      }),
    );
    renderAt("/painel");

    expect(await screen.findByText("Carregando a semana...")).toBeVisible();
  });

  it("asks the server again every minute while open", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    renderAt("/painel");
    await screen.findByText("Títulos sincronizados em 08/12/2026 10:00");
    answerWeek(() =>
      weeklySummary({
        ultimaSincronizacao: { titulosEm: "2026-12-08T13:30:00.000Z" },
      }),
    );

    await act(() => vi.advanceTimersByTimeAsync(60_000));

    expect(
      await screen.findByText("Títulos sincronizados em 08/12/2026 10:30"),
    ).toBeVisible();
  });
});
