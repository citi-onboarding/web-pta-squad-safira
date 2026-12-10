import {
  onlineManager,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { delay, http, HttpResponse } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createAuthApiClient } from "@/features/auth/api/auth-api-client";
import { AuthApiClientProvider } from "@/features/auth/components/auth-api-client-provider";
import {
  CLIENTE_ALTO_ID,
  RISCO_ALTO_ID,
  contactProblem,
  currentContact,
  highRisk,
  mediumRisk,
  riskList,
} from "@/features/churn-risk/__tests__/churn-risk-test-data";
import type {
  ChurnRiskList,
  ChurnRiskListItem,
} from "@/features/churn-risk/types/churn-risk";
import {
  customerOrderPage,
  customerProfile,
} from "@/features/customers/__tests__/customer-test-data";
import type { CustomerChurnRisk } from "@/features/customers/types/customer";
import { env } from "@/shared/lib/env/env";
import { server } from "@/shared/testing/msw/server";

import { routes } from "../router";

// FRONT-10 (S3T05): the page "Clientes em risco" against the S3T05 contract
// (backend PR #48, commit 948f349) with the DistriLux answer to question 20
// (backend PR #62, commit 94ac0d0), simulated with MSW.

const API = env.VITE_API_URL;

type Role = "VENDEDOR" | "GERENTE" | "FINANCEIRO" | "ADMINISTRADOR";

const NAMES: Record<Role, string> = {
  VENDEDOR: "Patrícia Lins",
  GERENTE: "Fernanda Cavalcanti",
  FINANCEIRO: "Sérgio Barros",
  ADMINISTRADOR: "Lucas Moura",
};

// The query of every GET /clientes-em-risco, as an object, in order.
let asked: Record<string, string>[] = [];

function answerList(
  answer: (
    query: URLSearchParams,
  ) => ChurnRiskList | Response | Promise<ChurnRiskList | Response> = () =>
    riskList(),
) {
  server.use(
    http.get(`${API}/clientes-em-risco`, async ({ request }) => {
      const query = new URL(request.url).searchParams;
      asked.push(Object.fromEntries(query));
      const result = await answer(query);
      return result instanceof Response ? result : HttpResponse.json(result);
    }),
  );
}

beforeEach(() => {
  asked = [];
});

// `sessionReady` holds the session answer, so a test can go offline after
// the session was asked and before the page reads anything else.
function renderAt(
  path: string,
  role: Role = "GERENTE",
  sessionReady: Promise<void> = Promise.resolve(),
) {
  server.use(
    http.get(`${API}/auth/me`, async () => {
      await sessionReady;
      return HttpResponse.json({
        id: "3f1c2a4e-8b7d-4c6a-9e2f-1a2b3c4d5e6f",
        nome: NAMES[role],
        papel: role,
      });
    }),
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

// The table and the phone cards show the same clients; the table is enough
// here, and the phone cards are checked in e2e/churn-risk.spec.ts.
async function findTable() {
  return screen.findByRole("table", { name: "Clientes em risco" });
}

async function findRows() {
  return within(await findTable())
    .getAllByRole("row")
    .slice(1);
}

async function findRowOf(name: string) {
  const rows = await findRows();
  const row = rows.find((candidate) =>
    within(candidate).queryByRole("link", { name }),
  );
  if (!row) {
    throw new Error(`No row for ${name}`);
  }
  return within(row);
}

function headers() {
  return within(screen.getByRole("table", { name: "Clientes em risco" }))
    .getAllByRole("columnheader")
    .map((header) => header.textContent);
}

// Renders the page with the browser offline once the session answered: the
// query of the page waits, paused, instead of failing.
async function renderOffline(path: string) {
  let answerSession = () => undefined as void;
  const sessionReady = new Promise<void>((resolve) => {
    answerSession = resolve;
  });
  renderAt(path, "GERENTE", sessionReady);
  await waitFor(() => {
    expect(asked).toEqual([]);
  });
  // The session request is on its way; it still answers once offline.
  await delay(20);
  onlineManager.setOnline(false);
  answerSession();
}

// Fills the dialog "Registrar contato". The next action is pasted: typing
// it key by key is slow under coverage, and how it is typed does not matter
// here.
async function fillContact(
  user: ReturnType<typeof userEvent.setup>,
  dialog: ReturnType<typeof within>,
  resultado = "Vai voltar a comprar",
  proximaAcao = "Ligar na segunda para fechar o pedido.",
) {
  await user.selectOptions(
    dialog.getByRole("combobox", { name: "Resultado" }),
    resultado,
  );
  await user.click(dialog.getByRole("textbox", { name: "Próxima ação" }));
  await user.paste(proximaAcao);
}

function sellerSelect() {
  return screen.getByRole("combobox", { name: "Vendedor" });
}

function segmentSelect() {
  return screen.getByRole("combobox", { name: "Segmento" });
}

describe("churn risk page: access", () => {
  it.each(["GERENTE", "FINANCEIRO", "VENDEDOR"] as const)(
    "opens for %s with the heading",
    async (role) => {
      answerList();
      renderAt("/clientes-em-risco", role);

      expect(
        await screen.findByRole("heading", {
          level: 1,
          name: "Clientes em risco",
        }),
      ).toBeInTheDocument();
    },
  );

  it("refuses the administrator and asks the API for nothing", async () => {
    answerList();
    renderAt("/clientes-em-risco", "ADMINISTRADOR");

    expect(
      await screen.findByText("Você não tem acesso a esta página"),
    ).toBeInTheDocument();
    expect(asked).toEqual([]);
  });

  it("is reached from the manager's menu", async () => {
    answerList();
    const router = renderAt("/clientes", "GERENTE");

    const menu = await screen.findByRole("navigation", { name: "Menu" });
    await userEvent
      .setup()
      .click(within(menu).getByRole("link", { name: "Clientes em risco" }));

    expect(address(router)).toBe("/clientes-em-risco");
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Clientes em risco",
      }),
    ).toBeInTheDocument();
  });
});

describe("churn risk page: the list", () => {
  it("shows the calculation time, the count and the clients in the API order", async () => {
    answerList();
    renderAt("/clientes-em-risco");

    const rows = await findRows();
    expect(
      rows.map((row) => within(row).getAllByRole("link")[0].textContent),
    ).toEqual(["Construtora Exemplo Ltda", "Elétrica Exemplo Ltda"]);
    expect(screen.getByText(/Calculado em 07\/12\/2026 06:00/)).toBeVisible();
    expect(screen.getByText("2 clientes")).toBeVisible();
    expect(asked).toEqual([{}]);
  });

  it("says 1 cliente for a single client", async () => {
    answerList(() => riskList([highRisk()]));
    renderAt("/clientes-em-risco");

    await findTable();
    expect(screen.getByText("1 cliente")).toBeVisible();
  });

  it("explains the list of every portfolio to the manager and finance", async () => {
    answerList();
    renderAt("/clientes-em-risco", "FINANCEIRO");

    expect(
      await screen.findByText(
        "Clientes com risco alto e médio de deixar de comprar, de todas as carteiras.",
      ),
    ).toBeVisible();
  });

  it("explains the list of the salesperson's portfolio", async () => {
    answerList();
    renderAt("/clientes-em-risco", "VENDEDOR");

    expect(
      await screen.findByText(
        "Clientes da sua carteira com risco alto e médio de deixar de comprar.",
      ),
    ).toBeVisible();
  });

  it("shows the columns with the salesperson for the manager", async () => {
    answerList();
    renderAt("/clientes-em-risco", "GERENTE");

    await findTable();
    expect(headers()).toEqual([
      "Cliente",
      "Vendedor",
      "Faixa",
      "Motivo principal",
      "Última compra",
      "Faturamento 12 meses",
      "Contato",
    ]);
  });

  it("leaves the salesperson column out for the salesperson", async () => {
    answerList();
    renderAt("/clientes-em-risco", "VENDEDOR");

    await findTable();
    expect(headers()).not.toContain("Vendedor");
  });

  it("shows every field of a high-risk client, with a link to the profile", async () => {
    answerList();
    renderAt("/clientes-em-risco");

    const row = await findRowOf("Construtora Exemplo Ltda");
    expect(
      row.getByRole("link", { name: "Construtora Exemplo Ltda" }),
    ).toHaveAttribute("href", `/clientes/${CLIENTE_ALTO_ID}`);
    for (const text of [
      "C9001",
      "Patrícia",
      "Risco alto",
      "Está há 75 dias sem comprar.",
      "23/09/2026",
      "R$ 48.300,00",
    ]) {
      expect(row.getByText(text)).toBeInTheDocument();
    }
  });

  it("shows the medium band", async () => {
    answerList();
    renderAt("/clientes-em-risco");

    const row = await findRowOf("Elétrica Exemplo Ltda");
    expect(row.getByText("Risco médio")).toBeInTheDocument();
  });

  it("shows a client without purchases and a negative revenue", async () => {
    answerList(() =>
      riskList([
        highRisk({ ultimaCompraEm: null, faturamento12MesesCentavos: -50_000 }),
      ]),
    );
    renderAt("/clientes-em-risco");

    const row = await findRowOf("Construtora Exemplo Ltda");
    expect(row.getByText("Sem compras")).toBeInTheDocument();
    expect(row.getByText("-R$ 500,00")).toBeInTheDocument();
  });

  it("shows the salesperson code when there is no portal user", async () => {
    answerList(() =>
      riskList([
        highRisk({ codigoVendedor: "Marcos Viana", vendedorNome: null }),
      ]),
    );
    renderAt("/clientes-em-risco");

    const row = await findRowOf("Construtora Exemplo Ltda");
    expect(row.getByText("Marcos Viana")).toBeInTheDocument();
  });
});

describe("churn risk page: contact deadline", () => {
  it("shows the deadline of a high-risk client within it", async () => {
    answerList();
    renderAt("/clientes-em-risco");

    const row = await findRowOf("Construtora Exemplo Ltda");
    expect(row.getByText("Contato até 09/12/2026")).toBeInTheDocument();
    expect(row.queryByText("Contato atrasado")).not.toBeInTheDocument();
  });

  it("marks a late contact instead of the deadline", async () => {
    answerList(() =>
      riskList([
        highRisk({ prazoContato: "2026-12-04", contatoAtrasado: true }),
      ]),
    );
    renderAt("/clientes-em-risco");

    const row = await findRowOf("Construtora Exemplo Ltda");
    expect(row.getByText("Contato atrasado")).toBeInTheDocument();
    expect(row.queryByText(/^Contato até/)).not.toBeInTheDocument();
  });

  it("shows no deadline for a medium-risk client", async () => {
    answerList();
    renderAt("/clientes-em-risco");

    const row = await findRowOf("Elétrica Exemplo Ltda");
    expect(row.getByText("Sem prazo")).toBeInTheDocument();
  });

  it("shows only the contact recorded on the current calculation, with its result and next action", async () => {
    answerList(() => riskList([highRisk({ contato: currentContact() })]));
    renderAt("/clientes-em-risco");

    const row = await findRowOf("Construtora Exemplo Ltda");
    expect(
      row.getByText(
        "Contato em 08/12/2026 por Fernanda Cavalcanti: Vai voltar a comprar. Próxima ação: Ligar na segunda para fechar o pedido.",
      ),
    ).toBeInTheDocument();
    expect(row.queryByText(/^Contato até/)).not.toBeInTheDocument();
    expect(
      row.queryByRole("button", { name: /Registrar contato/ }),
    ).not.toBeInTheDocument();
  });

  it.each([
    ["VAI_VOLTAR_A_COMPRAR", "Vai voltar a comprar"],
    ["SEM_INTERESSE", "Sem interesse"],
    ["PROBLEMA_COM_A_DISTRILUX", "Problema com a DistriLux"],
    ["SEM_RESPOSTA", "Não atendeu"],
    ["CLIENTE_PERDIDO", "Cliente perdido"],
  ] as const)("reads the result %s as %s", async (resultado, label) => {
    answerList(() =>
      riskList([
        highRisk({ contato: currentContact({ resultado, proximaAcao: "X" }) }),
      ]),
    );
    renderAt("/clientes-em-risco");

    const row = await findRowOf("Construtora Exemplo Ltda");
    expect(
      row.getByText(
        `Contato em 08/12/2026 por Fernanda Cavalcanti: ${label}. Próxima ação: X.`,
      ),
    ).toBeInTheDocument();
  });

  it("shows only the date and the name of a contact recorded before the result existed", async () => {
    answerList(() =>
      riskList([
        highRisk({
          contato: currentContact({ resultado: null, proximaAcao: null }),
        }),
      ]),
    );
    renderAt("/clientes-em-risco");

    const row = await findRowOf("Construtora Exemplo Ltda");
    expect(
      row.getByText("Contato em 08/12/2026 por Fernanda Cavalcanti"),
    ).toBeInTheDocument();
  });

  it("shows a contact of an earlier calculation beside the late chip, and lets the manager record a new one", async () => {
    answerList(() =>
      riskList([
        highRisk({
          prazoContato: "2026-12-04",
          contatoAtrasado: true,
          contato: currentContact({ em: "2026-12-01T12:00:00.000Z" }),
        }),
      ]),
    );
    renderAt("/clientes-em-risco");

    const row = await findRowOf("Construtora Exemplo Ltda");
    expect(row.getByText("Contato atrasado")).toBeInTheDocument();
    expect(
      row.getByText("Último contato em 01/12/2026 por Fernanda Cavalcanti"),
    ).toBeInTheDocument();
    expect(
      row.getByRole("button", {
        name: "Registrar contato com Construtora Exemplo Ltda",
      }),
    ).toBeInTheDocument();
  });
});

describe("churn risk page: filters", () => {
  it("offers every salesperson and segment of the list to the manager", async () => {
    answerList();
    renderAt("/clientes-em-risco");

    await findTable();
    expect(
      within(sellerSelect())
        .getAllByRole("option")
        .map((option) => option.textContent),
    ).toEqual(["Todos os vendedores", "Juliana", "Patrícia"]);
    expect(
      within(segmentSelect())
        .getAllByRole("option")
        .map((option) => option.textContent),
    ).toEqual(["Todos os segmentos", "Construtora", "Revenda"]);
  });

  it("filters by salesperson through the address and the API", async () => {
    answerList();
    const router = renderAt("/clientes-em-risco");

    await findTable();
    await userEvent.setup().selectOptions(sellerSelect(), "Patrícia");

    await waitFor(() => {
      expect(asked.at(-1)).toEqual({ vendedor: "Patrícia Lins" });
    });
    expect(router.state.location.pathname).toBe("/clientes-em-risco");
    expect(
      new URLSearchParams(router.state.location.search).get("vendedor"),
    ).toBe("Patrícia Lins");
  });

  it("restores both filters from the address", async () => {
    answerList();
    renderAt(
      "/clientes-em-risco?vendedor=Patr%C3%ADcia+Lins&segmento=Construtora",
    );

    await findTable();
    expect(asked.at(-1)).toEqual({
      vendedor: "Patrícia Lins",
      segmento: "Construtora",
    });
    expect(sellerSelect()).toHaveValue("Patrícia Lins");
    expect(segmentSelect()).toHaveValue("Construtora");
  });

  it("goes back to every salesperson", async () => {
    answerList();
    const router = renderAt("/clientes-em-risco?vendedor=Patr%C3%ADcia+Lins");

    await findTable();
    await userEvent
      .setup()
      .selectOptions(sellerSelect(), "Todos os vendedores");

    await waitFor(() => {
      expect(asked.at(-1)).toEqual({});
    });
    expect(address(router)).toBe("/clientes-em-risco");
  });

  it("gives the salesperson only the segment filter and never sends vendedor", async () => {
    answerList();
    renderAt("/clientes-em-risco?vendedor=Juliana", "VENDEDOR");

    await findTable();
    expect(
      screen.queryByRole("combobox", { name: "Vendedor" }),
    ).not.toBeInTheDocument();
    expect(asked).toEqual([{}]);

    await userEvent.setup().selectOptions(segmentSelect(), "Construtora");

    await waitFor(() => {
      expect(asked.at(-1)).toEqual({ segmento: "Construtora" });
    });
  });

  it("keeps a salesperson that is not among the options", async () => {
    answerList();
    renderAt("/clientes-em-risco?vendedor=Rodrigo");

    await findTable();
    expect(sellerSelect()).toHaveValue("Rodrigo");
    expect(
      within(sellerSelect()).getByRole("option", {
        name: "Rodrigo (sem clientes em risco)",
      }),
    ).toBeInTheDocument();
  });

  it("restores the previous filter with the browser back button", async () => {
    answerList();
    const router = renderAt("/clientes-em-risco");

    await findTable();
    await userEvent.setup().selectOptions(segmentSelect(), "Revenda");
    await waitFor(() => {
      expect(segmentSelect()).toHaveValue("Revenda");
    });

    await router.navigate(-1);

    await waitFor(() => {
      expect(segmentSelect()).toHaveValue("");
    });
    expect(address(router)).toBe("/clientes-em-risco");
  });

  it("keeps the filters and the focus while the new list loads", async () => {
    answerList(async (query) => {
      if (query.get("segmento")) {
        await delay("infinite");
      }
      return riskList();
    });
    renderAt("/clientes-em-risco");

    await findTable();
    await userEvent.setup().selectOptions(segmentSelect(), "Revenda");

    expect(
      await screen.findByText("Carregando clientes em risco…"),
    ).toBeInTheDocument();
    expect(segmentSelect()).toHaveValue("Revenda");
    expect(segmentSelect()).toHaveFocus();
    expect(sellerSelect()).toBeInTheDocument();
  });

  it("keeps the filters when the list of a filter fails, so it can be cleared", async () => {
    answerList((query) =>
      query.get("segmento")
        ? HttpResponse.json({ title: "Error" }, { status: 500 })
        : riskList(),
    );
    renderAt("/clientes-em-risco?segmento=Revenda");

    expect(
      await screen.findByText(
        "Não foi possível carregar os clientes em risco. Tente de novo.",
      ),
    ).toBeInTheDocument();
    await userEvent
      .setup()
      .selectOptions(segmentSelect(), "Todos os segmentos");

    expect(await findTable()).toBeInTheDocument();
  });
});

describe("churn risk page: states", () => {
  it("announces the loading", async () => {
    server.use(
      http.get(`${API}/clientes-em-risco`, async () => {
        await delay("infinite");
        return HttpResponse.json(riskList());
      }),
    );
    renderAt("/clientes-em-risco");

    expect(
      await screen.findByText("Carregando clientes em risco…"),
    ).toBeInTheDocument();
  });

  it("shows a failure and tries again", async () => {
    let fail = true;
    answerList(() =>
      fail
        ? HttpResponse.json({ title: "Error" }, { status: 500 })
        : riskList(),
    );
    renderAt("/clientes-em-risco");

    expect(
      await screen.findByText(
        "Não foi possível carregar os clientes em risco. Tente de novo.",
      ),
    ).toBeInTheDocument();

    fail = false;
    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "Tentar de novo" }));

    expect(await findTable()).toBeInTheDocument();
  });

  it("says when no risk was calculated yet, without filters", async () => {
    answerList(() =>
      riskList([], { calculadoEm: null, segmentos: [], vendedores: [] }),
    );
    renderAt("/clientes-em-risco");

    expect(
      await screen.findByText("O risco ainda não foi calculado."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("A lista aparece depois do primeiro cálculo semanal."),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("combobox", { name: "Segmento" }),
    ).not.toBeInTheDocument();
  });

  it("says when nobody is at risk", async () => {
    answerList(() => riskList([]));
    renderAt("/clientes-em-risco");

    expect(
      await screen.findByText(
        "Nenhum cliente com risco alto ou médio no último cálculo.",
      ),
    ).toBeInTheDocument();
  });

  it("says when a filter finds nobody, and keeps the filters", async () => {
    answerList(() => riskList([]));
    renderAt("/clientes-em-risco?segmento=Revenda");

    expect(
      await screen.findByText("Nenhum cliente em risco com esses filtros."),
    ).toBeInTheDocument();
    expect(segmentSelect()).toHaveValue("Revenda");
  });

  it("keeps announcing the loading while the browser is offline", async () => {
    answerList();
    try {
      await renderOffline("/clientes-em-risco");

      expect(
        await screen.findByText("Carregando clientes em risco…"),
      ).toBeInTheDocument();
      expect(
        screen.queryByText(
          "Não foi possível carregar os clientes em risco. Tente de novo.",
        ),
      ).not.toBeInTheDocument();
    } finally {
      onlineManager.setOnline(true);
    }
    expect(await findTable()).toBeInTheDocument();
  });
});

describe("churn risk page: recording the contact", () => {
  const CONTACT = `${API}/clientes-em-risco/:riscoId/contato`;

  function answerContact(answer: () => Response) {
    const calls: { riscoId: string; body: unknown }[] = [];
    server.use(
      http.post(CONTACT, async ({ params, request }) => {
        calls.push({
          riscoId: String(params.riscoId),
          body: await request.json(),
        });
        return answer();
      }),
    );
    return calls;
  }

  // In the table: the phone cards repeat the same button.
  async function contactButton(name = "Construtora Exemplo Ltda") {
    return within(await findTable()).findByRole("button", {
      name: `Registrar contato com ${name}`,
    });
  }

  async function openDialog(user: ReturnType<typeof userEvent.setup>) {
    await user.click(await contactButton());
    return within(
      await screen.findByRole("dialog", { name: "Registrar contato" }),
    );
  }

  it("records the result and the next action, then focuses the recorded contact", async () => {
    answerList();
    const calls = answerContact(() =>
      HttpResponse.json(highRisk({ contato: currentContact() })),
    );
    renderAt("/clientes-em-risco");
    const user = userEvent.setup();

    const dialog = await openDialog(user);
    expect(
      dialog.getByText(
        "Registre a tentativa de contato com Construtora Exemplo Ltda. O portal guarda a data e o seu nome, e o registro não pode ser desfeito.",
      ),
    ).toBeInTheDocument();
    expect(
      within(dialog.getByRole("combobox", { name: "Resultado" }))
        .getAllByRole("option")
        .map((option) => option.textContent),
    ).toEqual([
      "Escolha o resultado",
      "Vai voltar a comprar",
      "Sem interesse",
      "Problema com a DistriLux",
      "Não atendeu",
      "Cliente perdido",
    ]);
    expect(
      dialog.getByRole("textbox", { name: "Próxima ação" }),
    ).toHaveAttribute("maxlength", "500");
    await fillContact(user, dialog);
    await user.click(dialog.getByRole("button", { name: "Registrar contato" }));

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(calls).toEqual([
      {
        riscoId: RISCO_ALTO_ID,
        body: {
          resultado: "VAI_VOLTAR_A_COMPRAR",
          proximaAcao: "Ligar na segunda para fechar o pedido.",
        },
      },
    ]);
    const row = await findRowOf("Construtora Exemplo Ltda");
    const recorded = row.getByText(
      "Contato em 08/12/2026 por Fernanda Cavalcanti: Vai voltar a comprar. Próxima ação: Ligar na segunda para fechar o pedido.",
    );
    await waitFor(() => {
      expect(recorded).toHaveFocus();
    });
    expect(
      screen.getByText("Contato com Construtora Exemplo Ltda registrado."),
    ).toBeInTheDocument();
  });

  it("lets the salesperson record a contact of their portfolio", async () => {
    answerList();
    const calls = answerContact(() =>
      HttpResponse.json(
        highRisk({
          contato: currentContact({
            porNome: "Patrícia Lins",
            resultado: "CLIENTE_PERDIDO",
            proximaAcao: "Fechou com outro distribuidor.",
          }),
        }),
      ),
    );
    renderAt("/clientes-em-risco", "VENDEDOR");
    const user = userEvent.setup();

    const dialog = await openDialog(user);
    await fillContact(
      user,
      dialog,
      "Cliente perdido",
      "  Fechou com outro distribuidor.  ",
    );
    await user.click(dialog.getByRole("button", { name: "Registrar contato" }));

    const row = await findRowOf("Construtora Exemplo Ltda");
    expect(
      await row.findByText(
        "Contato em 08/12/2026 por Patrícia Lins: Cliente perdido. Próxima ação: Fechou com outro distribuidor.",
      ),
    ).toBeInTheDocument();
    expect(calls.map((call) => call.body)).toEqual([
      {
        resultado: "CLIENTE_PERDIDO",
        proximaAcao: "Fechou com outro distribuidor.",
      },
    ]);
  });

  it("asks for the result and the next action before sending", async () => {
    answerList();
    const calls = answerContact(() => HttpResponse.json(highRisk()));
    renderAt("/clientes-em-risco");
    const user = userEvent.setup();

    const dialog = await openDialog(user);
    await user.type(
      dialog.getByRole("textbox", { name: "Próxima ação" }),
      "   ",
    );
    await user.click(dialog.getByRole("button", { name: "Registrar contato" }));

    expect(await dialog.findByText("Escolha o resultado.")).toBeVisible();
    expect(dialog.getByText("Escreva a próxima ação.")).toBeVisible();
    expect(dialog.getByRole("combobox", { name: "Resultado" })).toBeInvalid();
    expect(calls).toEqual([]);
  });

  it("sends nothing when the manager cancels, and starts empty the next time", async () => {
    answerList();
    const calls = answerContact(() => HttpResponse.json(highRisk()));
    renderAt("/clientes-em-risco");
    const user = userEvent.setup();

    let dialog = await openDialog(user);
    await fillContact(user, dialog);
    await user.click(dialog.getByRole("button", { name: "Cancelar" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(calls).toEqual([]);
    dialog = await openDialog(user);
    expect(dialog.getByRole("combobox", { name: "Resultado" })).toHaveValue("");
    expect(dialog.getByRole("textbox", { name: "Próxima ação" })).toHaveValue(
      "",
    );
  });

  it.each([
    [
      "CONTATO_JA_REGISTRADO",
      () =>
        HttpResponse.json(contactProblem("CONTATO_JA_REGISTRADO"), {
          status: 409,
        }),
      "O contato deste cliente já foi registrado.",
    ],
    [
      "RISCO_DESATUALIZADO",
      () =>
        HttpResponse.json(contactProblem("RISCO_DESATUALIZADO"), {
          status: 409,
        }),
      "O risco foi recalculado. Atualize a lista.",
    ],
    [
      "404",
      () => HttpResponse.json({ title: "Not Found" }, { status: 404 }),
      "O risco foi recalculado. Atualize a lista.",
    ],
  ])(
    "explains %s, focuses it and reads the list again",
    async (_code, answer, message) => {
      answerList();
      answerContact(answer);
      renderAt("/clientes-em-risco");
      const user = userEvent.setup();

      const dialog = await openDialog(user);
      await fillContact(user, dialog);
      await user.click(
        dialog.getByRole("button", { name: "Registrar contato" }),
      );

      const notice = await screen.findByText(message);
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      await waitFor(() => {
        expect(asked.length).toBe(2);
      });
      await waitFor(() => {
        expect(notice.closest("[tabindex]")).toHaveFocus();
      });
    },
  );

  it("closes the dialog and explains a refusal before the list read again answers", async () => {
    let release = () => undefined as void;
    const released = new Promise<void>((resolve) => {
      release = resolve;
    });
    answerList(async () => {
      if (asked.length > 1) {
        await released;
      }
      return riskList();
    });
    answerContact(() =>
      HttpResponse.json(contactProblem("CONTATO_JA_REGISTRADO"), {
        status: 409,
      }),
    );
    renderAt("/clientes-em-risco");
    const user = userEvent.setup();

    try {
      const dialog = await openDialog(user);
      await fillContact(user, dialog);
      await user.click(
        dialog.getByRole("button", { name: "Registrar contato" }),
      );

      const notice = await screen.findByText(
        "O contato deste cliente já foi registrado.",
      );
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      await waitFor(() => {
        expect(notice.closest("[tabindex]")).toHaveFocus();
      });
      expect(asked.length).toBe(2);
    } finally {
      release();
    }
  });

  it("keeps the dialog open with what was typed on a server failure", async () => {
    answerList();
    answerContact(() => HttpResponse.json({ title: "Error" }, { status: 500 }));
    renderAt("/clientes-em-risco");
    const user = userEvent.setup();

    const dialog = await openDialog(user);
    await fillContact(user, dialog);
    await user.click(dialog.getByRole("button", { name: "Registrar contato" }));

    expect(
      await dialog.findByText(
        "Não foi possível registrar o contato. Tente de novo.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(dialog.getByRole("combobox", { name: "Resultado" })).toHaveValue(
      "VAI_VOLTAR_A_COMPRAR",
    );
    expect(dialog.getByRole("textbox", { name: "Próxima ação" })).toHaveValue(
      "Ligar na segunda para fechar o pedido.",
    );
  });

  it("shows no contact button to finance", async () => {
    answerList();
    renderAt("/clientes-em-risco", "FINANCEIRO");

    await findTable();
    expect(
      screen.queryByRole("button", { name: /Registrar contato/ }),
    ).not.toBeInTheDocument();
  });

  it("offers the button on every client without a current contact", async () => {
    answerList();
    renderAt("/clientes-em-risco");

    expect(await contactButton()).toBeInTheDocument();
    expect(await contactButton("Elétrica Exemplo Ltda")).toBeInTheDocument();
  });
});

describe("from the list to the client profile", () => {
  function serveProfile() {
    server.use(
      http.get(`${API}/clientes/:id`, () =>
        HttpResponse.json(customerProfile({ id: CLIENTE_ALTO_ID })),
      ),
      http.get(`${API}/pedidos`, () =>
        HttpResponse.json(customerOrderPage([])),
      ),
    );
  }

  async function openProfile(path: string) {
    answerList();
    serveProfile();
    const rendered = renderAt(path);
    const row = await findRowOf("Construtora Exemplo Ltda");
    await userEvent
      .setup()
      .click(row.getByRole("link", { name: "Construtora Exemplo Ltda" }));
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Construtora Exemplo Ltda",
      }),
    ).toBeInTheDocument();
    return rendered;
  }

  it("keeps Clientes em risco marked in the menu", async () => {
    await openProfile("/clientes-em-risco");

    const menu = screen.getByRole("navigation", { name: "Menu" });
    expect(
      within(menu).getByRole("link", { name: "Clientes em risco" }),
    ).toHaveAttribute("aria-current", "page");
    expect(
      within(menu).getByRole("link", { name: "Clientes" }),
    ).not.toHaveAttribute("aria-current");
    expect(
      within(within(menu).getByRole("combobox", { name: "Ir para" })).getByRole(
        "option",
        { selected: true },
      ),
    ).toHaveTextContent("Dentro de Clientes em risco");
  });

  it("goes back to the list with its filters", async () => {
    const router = await openProfile("/clientes-em-risco?segmento=Construtora");

    await userEvent
      .setup()
      .click(
        screen.getByRole("link", { name: "Voltar para Clientes em risco" }),
      );

    await findRowOf("Construtora Exemplo Ltda");
    expect(router.state.location.pathname).toBe("/clientes-em-risco");
    expect(router.state.location.search).toBe("?segmento=Construtora");
  });

  it("keeps the entry and the way back for an address in another letter case", async () => {
    const router = await openProfile("/Clientes-em-risco?segmento=Construtora");

    const menu = screen.getByRole("navigation", { name: "Menu" });
    expect(
      within(menu).getByRole("link", { name: "Clientes em risco" }),
    ).toHaveAttribute("aria-current", "page");
    await userEvent
      .setup()
      .click(
        screen.getByRole("link", { name: "Voltar para Clientes em risco" }),
      );

    await findRowOf("Construtora Exemplo Ltda");
    expect(address(router)).toBe("/Clientes-em-risco?segmento=Construtora");
  });

  it("does not mark the entry from an unrelated navigation state", async () => {
    answerList();
    serveProfile();
    const router = renderAt("/clientes");
    await screen.findByRole("heading", { level: 1, name: "Clientes" });

    await router.navigate(`/clientes/${CLIENTE_ALTO_ID}`, {
      state: { from: "/clientes-em-risco" },
    });

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Construtora Exemplo Ltda",
      }),
    ).toBeInTheDocument();
    const menu = screen.getByRole("navigation", { name: "Menu" });
    expect(
      within(menu).getByRole("link", { name: "Clientes" }),
    ).toHaveAttribute("aria-current", "page");
    expect(
      screen.getByRole("link", { name: "Voltar para Clientes" }),
    ).toBeInTheDocument();
  });
});

describe("contact in the client profile", () => {
  const PROFILE_RISK: CustomerChurnRisk = {
    faixa: "ALTO",
    motivoPrincipal: "Está há 75 dias sem comprar.",
    calculadoEm: "2026-12-07T09:00:00.000Z",
  };

  let profileReads = 0;

  // `reread` is the risk of the profile from its second read on, as after
  // a new calculation.
  function serveProfile(
    risco: CustomerChurnRisk | null = PROFILE_RISK,
    segmento = "Construtora",
    reread: CustomerChurnRisk | null = risco,
  ) {
    profileReads = 0;
    server.use(
      http.get(`${API}/clientes/:id`, () => {
        profileReads += 1;
        return HttpResponse.json(
          customerProfile({
            id: CLIENTE_ALTO_ID,
            risco: profileReads === 1 ? risco : reread,
            segmento,
          }),
        );
      }),
      http.get(`${API}/pedidos`, () =>
        HttpResponse.json(customerOrderPage([])),
      ),
    );
  }

  function answerContact(answer: () => Response) {
    const calls: string[] = [];
    server.use(
      http.post(`${API}/clientes-em-risco/:riscoId/contato`, ({ params }) => {
        calls.push(String(params.riscoId));
        return answer();
      }),
    );
    return calls;
  }

  async function findRiskCard() {
    return within(
      await screen.findByRole("region", { name: "Risco de deixar de comprar" }),
    );
  }

  async function recordFromProfile(
    card: Awaited<ReturnType<typeof findRiskCard>>,
  ) {
    const user = userEvent.setup();
    await user.click(
      await card.findByRole("button", {
        name: "Registrar contato com Construtora Exemplo Ltda",
      }),
    );
    const dialog = within(
      await screen.findByRole("dialog", { name: "Registrar contato" }),
    );
    await fillContact(user, dialog);
    await user.click(dialog.getByRole("button", { name: "Registrar contato" }));
  }

  it("shows the late contact of the client, from the list without filters", async () => {
    answerList(() => riskList([highRisk({ contatoAtrasado: true })]));
    serveProfile();
    renderAt(`/clientes/${CLIENTE_ALTO_ID}`);

    const card = await findRiskCard();
    expect(await card.findByText("Contato atrasado")).toBeVisible();
    expect(card.getByText("Contato")).toBeVisible();
    expect(asked).toEqual([{}]);
  });

  it("finds the client whose segment changed after the calculation", async () => {
    answerList();
    serveProfile(PROFILE_RISK, "Revenda");
    renderAt(`/clientes/${CLIENTE_ALTO_ID}`);

    const card = await findRiskCard();
    expect(await card.findByText("Contato até 09/12/2026")).toBeVisible();
    expect(asked).toEqual([{}]);
  });

  it("reuses the list the page Clientes em risco already read", async () => {
    answerList();
    serveProfile();
    const router = renderAt("/clientes-em-risco");
    await findTable();

    await router.navigate(`/clientes/${CLIENTE_ALTO_ID}`);

    const card = await findRiskCard();
    expect(await card.findByText("Contato até 09/12/2026")).toBeVisible();
    expect(asked).toEqual([{}]);
  });

  it("shows the contact recorded on the current calculation", async () => {
    answerList(() => riskList([highRisk({ contato: currentContact() })]));
    serveProfile();
    renderAt(`/clientes/${CLIENTE_ALTO_ID}`);

    const card = await findRiskCard();
    expect(
      await card.findByText(
        "Contato em 08/12/2026 por Fernanda Cavalcanti: Vai voltar a comprar. Próxima ação: Ligar na segunda para fechar o pedido.",
      ),
    ).toBeVisible();
    expect(
      card.queryByRole("button", { name: /Registrar contato/ }),
    ).not.toBeInTheDocument();
  });

  it("lets the manager record the contact from the profile", async () => {
    answerList();
    const calls = answerContact(() =>
      HttpResponse.json(highRisk({ contato: currentContact() })),
    );
    serveProfile();
    renderAt(`/clientes/${CLIENTE_ALTO_ID}`);

    const card = await findRiskCard();
    await recordFromProfile(card);

    const recorded = await card.findByText(
      "Contato em 08/12/2026 por Fernanda Cavalcanti: Vai voltar a comprar. Próxima ação: Ligar na segunda para fechar o pedido.",
    );
    await waitFor(() => {
      expect(recorded).toHaveFocus();
    });
    expect(calls).toEqual([RISCO_ALTO_ID]);
    expect(
      screen.getByText("Contato com Construtora Exemplo Ltda registrado."),
    ).toBeVisible();
  });

  const OUTDATED = () =>
    HttpResponse.json(contactProblem("RISCO_DESATUALIZADO"), { status: 409 });
  const NOT_FOUND = () =>
    HttpResponse.json({ title: "Not Found" }, { status: 404 });

  it.each([
    ["RISCO_DESATUALIZADO", OUTDATED, PROFILE_RISK, "Risco alto"],
    ["404", NOT_FOUND, PROFILE_RISK, "Risco alto"],
    [
      "RISCO_DESATUALIZADO, read again with a low band,",
      OUTDATED,
      { ...PROFILE_RISK, faixa: "BAIXO", motivoPrincipal: "Voltou a comprar." },
      "Risco baixo",
    ],
    [
      "404, read again without a risk,",
      NOT_FOUND,
      null,
      "O risco de deixar de comprar aparece aqui quando estiver calculado.",
    ],
  ] as const)(
    "explains %s even when the client leaves the list, reads the profile again and keeps the focus",
    async (_code, answer, reread, shown) => {
      let first = true;
      answerList(() => {
        const list = first ? riskList() : riskList([]);
        first = false;
        return list;
      });
      answerContact(answer);
      serveProfile(PROFILE_RISK, "Construtora", reread);
      renderAt(`/clientes/${CLIENTE_ALTO_ID}`);

      await recordFromProfile(await findRiskCard());

      await waitFor(() => {
        expect(profileReads).toBe(2);
      });
      const card = await findRiskCard();
      expect(await card.findByText(shown)).toBeVisible();
      const notice = card.getByText(
        "O risco foi recalculado. Atualize a lista.",
      );
      expect(notice).toBeVisible();
      await waitFor(() => {
        expect(notice.closest("[tabindex]")).toHaveFocus();
      });
    },
  );

  it("explains a contact already recorded and shows it", async () => {
    let first = true;
    answerList(() => {
      const list = first
        ? riskList()
        : riskList([highRisk({ contato: currentContact() })]);
      first = false;
      return list;
    });
    answerContact(() =>
      HttpResponse.json(contactProblem("CONTATO_JA_REGISTRADO"), {
        status: 409,
      }),
    );
    serveProfile();
    renderAt(`/clientes/${CLIENTE_ALTO_ID}`);

    const card = await findRiskCard();
    await recordFromProfile(card);

    expect(
      await card.findByText("O contato deste cliente já foi registrado."),
    ).toBeVisible();
    expect(
      await card.findByText(/^Contato em 08\/12\/2026 por Fernanda Cavalcanti/),
    ).toBeVisible();
    await waitFor(() => {
      expect(profileReads).toBe(2);
    });
  });

  it("lets the salesperson record the contact from the profile", async () => {
    answerList();
    serveProfile();
    renderAt(`/clientes/${CLIENTE_ALTO_ID}`, "VENDEDOR");

    const card = await findRiskCard();
    expect(
      await card.findByRole("button", {
        name: "Registrar contato com Construtora Exemplo Ltda",
      }),
    ).toBeVisible();
  });

  it("shows the contact without the button to finance", async () => {
    answerList();
    serveProfile();
    renderAt(`/clientes/${CLIENTE_ALTO_ID}`, "FINANCEIRO");

    const card = await findRiskCard();
    expect(await card.findByText("Contato até 09/12/2026")).toBeVisible();
    expect(
      card.queryByRole("button", { name: /Registrar contato/ }),
    ).not.toBeInTheDocument();
  });

  it("asks nothing about the contact for a low risk", async () => {
    answerList();
    serveProfile({ ...PROFILE_RISK, faixa: "BAIXO" });
    renderAt(`/clientes/${CLIENTE_ALTO_ID}`);

    const card = await findRiskCard();
    expect(card.getByText("Risco baixo")).toBeVisible();
    expect(card.queryByText("Contato")).not.toBeInTheDocument();
    expect(asked).toEqual([]);
  });

  it("says when the contact cannot be read", async () => {
    answerList(() => new HttpResponse(null, { status: 500 }));
    serveProfile();
    renderAt(`/clientes/${CLIENTE_ALTO_ID}`);

    const card = await findRiskCard();
    expect(
      await card.findByText("Não foi possível carregar o contato."),
    ).toBeVisible();
  });

  it("keeps loading the contact while the browser is offline", async () => {
    let answerProfile = () => undefined as void;
    const profileReady = new Promise<void>((resolve) => {
      answerProfile = resolve;
    });
    let profileAsked = false;
    server.use(
      http.get(`${API}/clientes/:id`, async () => {
        profileAsked = true;
        await profileReady;
        return HttpResponse.json(
          customerProfile({ id: CLIENTE_ALTO_ID, risco: PROFILE_RISK }),
        );
      }),
      http.get(`${API}/pedidos`, () =>
        HttpResponse.json(customerOrderPage([])),
      ),
    );
    answerList();
    renderAt(`/clientes/${CLIENTE_ALTO_ID}`);
    await waitFor(() => {
      expect(profileAsked).toBe(true);
    });

    // The profile is on its way; the list is asked once it arrives.
    onlineManager.setOnline(false);
    try {
      answerProfile();
      const card = await findRiskCard();
      expect(await card.findByText("Carregando o contato…")).toBeVisible();
      expect(
        card.queryByText("Não foi possível carregar o contato."),
      ).not.toBeInTheDocument();
      expect(asked).toEqual([]);
    } finally {
      onlineManager.setOnline(true);
    }
  });
});

// A list of `count` high-risk clients, "Cliente 01" to "Cliente NN", in the
// order the API sends them.
function manyRisks(count: number): ChurnRiskListItem[] {
  return Array.from({ length: count }, (_, index) => {
    const number = String(index + 1).padStart(2, "0");
    const id = String(index + 1).padStart(12, "0");
    return highRisk({
      riscoId: `019a0000-0000-7000-8000-${id}`,
      cliente: {
        id: `019a0000-0000-7000-9000-${id}`,
        codigoErp: `C${number}`,
        razaoSocial: `Cliente ${number}`,
        segmento: "Construtora",
      },
    });
  });
}

async function clientNames() {
  return (await findRows()).map(
    (row) => within(row).getAllByRole("link")[0].textContent,
  );
}

function lateOnlyBox() {
  return screen.getByRole("checkbox", { name: "Só com contato atrasado" });
}

describe("churn risk page: only the late contacts", () => {
  const LATE_AND_ON_TIME = () =>
    riskList([
      mediumRisk(),
      highRisk({ contatoAtrasado: true }),
      highRisk({
        riscoId: "019a0000-0000-7000-8000-000000000199",
        cliente: {
          id: "019a0000-0000-7000-8000-000000000099",
          codigoErp: "C9099",
          razaoSocial: "Iluminação Exemplo Ltda",
          segmento: "Construtora",
        },
      }),
    ]);

  it("lists only the late clients, in the address and without asking the API again", async () => {
    answerList(LATE_AND_ON_TIME);
    const router = renderAt("/clientes-em-risco");
    await findTable();

    expect(lateOnlyBox()).not.toBeChecked();
    await userEvent.setup().click(lateOnlyBox());

    expect(address(router)).toBe("/clientes-em-risco?atrasado=1");
    await waitFor(async () => {
      expect(await clientNames()).toEqual(["Construtora Exemplo Ltda"]);
    });
    expect(screen.getByText("1 cliente")).toBeVisible();
    expect(asked).toEqual([{}]);
  });

  it("restores the late filter from the address and never sends it", async () => {
    answerList(LATE_AND_ON_TIME);
    renderAt("/clientes-em-risco?atrasado=1&segmento=Construtora", "VENDEDOR");

    expect(await clientNames()).toEqual(["Construtora Exemplo Ltda"]);
    expect(lateOnlyBox()).toBeChecked();
    expect(asked).toEqual([{ segmento: "Construtora" }]);
  });

  it("says when no client is late, and keeps the filters", async () => {
    answerList(() => riskList([highRisk(), mediumRisk()]));
    renderAt("/clientes-em-risco?atrasado=1");

    expect(
      await screen.findByText("Nenhum cliente em risco com esses filtros."),
    ).toBeVisible();
    expect(lateOnlyBox()).toBeChecked();
    expect(segmentSelect()).toBeVisible();
  });

  it("shows every client again when it is turned off", async () => {
    answerList(LATE_AND_ON_TIME);
    const router = renderAt("/clientes-em-risco?atrasado=1");
    await findTable();

    await userEvent.setup().click(lateOnlyBox());

    expect(address(router)).toBe("/clientes-em-risco");
    await waitFor(async () => {
      expect(await clientNames()).toHaveLength(3);
    });
    expect(asked).toEqual([{}]);
  });
});

describe("churn risk page: pages of 25", () => {
  it("shows the first 25 clients and the total", async () => {
    answerList(() => riskList(manyRisks(26)));
    renderAt("/clientes-em-risco");

    const names = await clientNames();
    expect(names).toHaveLength(25);
    expect(names[0]).toBe("Cliente 01");
    expect(names[24]).toBe("Cliente 25");
    expect(screen.getByText("26 clientes")).toBeVisible();
    expect(
      within(screen.getByRole("navigation", { name: "Paginação" })).getByRole(
        "link",
        { name: "Página 2" },
      ),
    ).toHaveAttribute("href", "/clientes-em-risco?pagina=2");
  });

  it("shows the second page from the address without asking the API again", async () => {
    answerList(() => riskList(manyRisks(26)));
    const router = renderAt("/clientes-em-risco");
    await findTable();

    await userEvent
      .setup()
      .click(screen.getByRole("link", { name: "Página 2" }));

    expect(address(router)).toBe("/clientes-em-risco?pagina=2");
    await waitFor(async () => {
      expect(await clientNames()).toEqual(["Cliente 26"]);
    });
    expect(screen.getByText("26 clientes")).toBeVisible();
    expect(asked).toEqual([{}]);
  });

  it("moves a page out of range to the last page", async () => {
    answerList(() => riskList(manyRisks(26)));
    const router = renderAt("/clientes-em-risco?pagina=9");

    await waitFor(async () => {
      expect(await clientNames()).toEqual(["Cliente 26"]);
    });
    await waitFor(() => {
      expect(address(router)).toBe("/clientes-em-risco?pagina=2");
    });
  });

  it("goes back to page 1 when the segment changes", async () => {
    answerList(() => riskList(manyRisks(26)));
    const router = renderAt("/clientes-em-risco?pagina=2");
    await findTable();

    await userEvent.setup().selectOptions(segmentSelect(), "Construtora");

    expect(address(router)).toBe("/clientes-em-risco?segmento=Construtora");
    await waitFor(async () => {
      expect((await clientNames())[0]).toBe("Cliente 01");
    });
  });

  it("goes back to page 1 when the late filter changes, and counts the filtered clients", async () => {
    answerList(() =>
      riskList(
        manyRisks(30).map((item, index) => ({
          ...item,
          contatoAtrasado: index % 2 === 0,
        })),
      ),
    );
    const router = renderAt("/clientes-em-risco?pagina=2");
    await findTable();

    await userEvent.setup().click(lateOnlyBox());

    expect(address(router)).toBe("/clientes-em-risco?atrasado=1");
    await waitFor(() => {
      expect(screen.getByText("15 clientes")).toBeVisible();
    });
    expect((await clientNames())[0]).toBe("Cliente 01");
    expect(
      screen.queryByRole("navigation", { name: "Paginação" }),
    ).not.toBeInTheDocument();
  });

  it("goes back to page 1 when the salesperson changes", async () => {
    answerList(() => riskList(manyRisks(26)));
    const router = renderAt("/clientes-em-risco?pagina=2");
    await findTable();

    await userEvent.setup().selectOptions(sellerSelect(), "Patrícia");

    expect(address(router)).toBe(
      "/clientes-em-risco?vendedor=Patr%C3%ADcia+Lins",
    );
  });
});

describe("churn risk page: stale calculation warning", () => {
  const STALE = "O cálculo desta semana não rodou. Mostrando o de 07/12/2026.";

  // Only the date is faked: MSW and the user events keep their timers.
  function today(iso: string) {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(iso));
  }

  afterEach(() => {
    vi.useRealTimers();
  });

  it("warns when the calculation is 8 days old", async () => {
    today("2026-12-15T12:00:00-03:00");
    answerList();
    renderAt("/clientes-em-risco");

    expect(await screen.findByText(STALE)).toBeVisible();
  });

  it("warns from the start of the eighth day in Recife", async () => {
    today("2026-12-15T00:00:00-03:00");
    answerList();
    renderAt("/clientes-em-risco");

    expect(await screen.findByText(STALE)).toBeVisible();
  });

  it.each([
    ["exactly 7 days old", "2026-12-14T12:00:00-03:00"],
    ["7 days old in Recife and 8 in UTC", "2026-12-14T23:30:00-03:00"],
    ["from this week", "2026-12-09T12:00:00-03:00"],
  ])("does not warn when the calculation is %s", async (_case, now) => {
    today(now);
    answerList();
    renderAt("/clientes-em-risco");

    await findTable();
    expect(
      screen.queryByText(/O cálculo desta semana não rodou/),
    ).not.toBeInTheDocument();
  });

  it("does not warn before the first calculation", async () => {
    today("2026-12-30T12:00:00-03:00");
    answerList(() => riskList([], { calculadoEm: null }));
    renderAt("/clientes-em-risco");

    expect(
      await screen.findByText("O risco ainda não foi calculado."),
    ).toBeVisible();
    expect(
      screen.queryByText(/O cálculo desta semana não rodou/),
    ).not.toBeInTheDocument();
  });
});
