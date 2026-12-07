import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { delay, http, HttpResponse } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { beforeEach, describe, expect, it } from "vitest";

import { createAuthApiClient } from "@/features/auth/api/auth-api-client";
import { AuthApiClientProvider } from "@/features/auth/components/auth-api-client-provider";
import {
  CLIENTE_ALTO_ID,
  RISCO_ALTO_ID,
  contactProblem,
  highRisk,
  riskList,
} from "@/features/churn-risk/__tests__/churn-risk-test-data";
import type { ChurnRiskList } from "@/features/churn-risk/types/churn-risk";
import {
  customerOrderPage,
  customerProfile,
} from "@/features/customers/__tests__/customer-test-data";
import type { CustomerChurnRisk } from "@/features/customers/types/customer";
import { env } from "@/shared/lib/env/env";
import { server } from "@/shared/testing/msw/server";

import { routes } from "../router";

// FRONT-10 (S3T05): the page "Clientes em risco" against the S3T05 contract
// (backend PR #48, commit 948f349), simulated with MSW.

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
  answer: (query: URLSearchParams) => ChurnRiskList | Response = () =>
    riskList(),
) {
  server.use(
    http.get(`${API}/clientes-em-risco`, ({ request }) => {
      const query = new URL(request.url).searchParams;
      asked.push(Object.fromEntries(query));
      const result = answer(query);
      return result instanceof Response ? result : HttpResponse.json(result);
    }),
  );
}

beforeEach(() => {
  asked = [];
});

function renderAt(path: string, role: Role = "GERENTE") {
  server.use(
    http.get(`${API}/auth/me`, () =>
      HttpResponse.json({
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
      "Risco",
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
    expect(row.getByText("Prazo: 14/12/2026")).toBeInTheDocument();
    expect(row.queryByText("Contato atrasado")).not.toBeInTheDocument();
  });

  it("marks a late contact", async () => {
    answerList(() =>
      riskList([
        highRisk({ prazoContato: "2026-12-04", contatoAtrasado: true }),
      ]),
    );
    renderAt("/clientes-em-risco");

    const row = await findRowOf("Construtora Exemplo Ltda");
    expect(row.getByText("Contato atrasado")).toBeInTheDocument();
    expect(row.getByText("Prazo: 04/12/2026")).toBeInTheDocument();
  });

  it("shows no deadline for a medium-risk client", async () => {
    answerList();
    renderAt("/clientes-em-risco");

    const row = await findRowOf("Elétrica Exemplo Ltda");
    expect(row.getByText("Sem prazo")).toBeInTheDocument();
  });

  it("shows only the contact recorded on the current calculation", async () => {
    answerList(() =>
      riskList([
        highRisk({
          contato: {
            em: "2026-12-08T13:30:00.000Z",
            porNome: "Fernanda Cavalcanti",
          },
        }),
      ]),
    );
    renderAt("/clientes-em-risco");

    const row = await findRowOf("Construtora Exemplo Ltda");
    expect(
      row.getByText(
        "Contato registrado em 08/12/2026 10:30 por Fernanda Cavalcanti",
      ),
    ).toBeInTheDocument();
    expect(row.queryByText(/^Prazo:/)).not.toBeInTheDocument();
    expect(
      row.queryByRole("button", { name: /Marcar contato/ }),
    ).not.toBeInTheDocument();
  });

  it("shows a contact of an earlier calculation beside the deadline, and lets the manager record a new one", async () => {
    answerList(() =>
      riskList([
        highRisk({
          prazoContato: "2026-12-04",
          contatoAtrasado: true,
          contato: {
            em: "2026-12-01T12:00:00.000Z",
            porNome: "Fernanda Cavalcanti",
          },
        }),
      ]),
    );
    renderAt("/clientes-em-risco");

    const row = await findRowOf("Construtora Exemplo Ltda");
    expect(row.getByText("Contato atrasado")).toBeInTheDocument();
    expect(row.getByText("Prazo: 04/12/2026")).toBeInTheDocument();
    expect(
      row.getByText(
        "Último contato em 01/12/2026 09:00 por Fernanda Cavalcanti",
      ),
    ).toBeInTheDocument();
    expect(
      row.getByRole("button", {
        name: "Marcar contato com Construtora Exemplo Ltda",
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
});

describe("churn risk page: recording the contact", () => {
  const CONTACT = `${API}/clientes-em-risco/:riscoId/contato`;

  function answerContact(answer: () => Response) {
    const calls: string[] = [];
    server.use(
      http.post(CONTACT, ({ params }) => {
        calls.push(String(params.riscoId));
        return answer();
      }),
    );
    return calls;
  }

  // In the table: the phone cards repeat the same button.
  async function contactButton(name = "Construtora Exemplo Ltda") {
    return within(await findTable()).findByRole("button", {
      name: `Marcar contato com ${name}`,
    });
  }

  it("records the contact after the confirmation", async () => {
    answerList();
    const calls = answerContact(() =>
      HttpResponse.json(
        highRisk({
          contato: {
            em: "2026-12-08T13:30:00.000Z",
            porNome: "Fernanda Cavalcanti",
          },
        }),
      ),
    );
    renderAt("/clientes-em-risco");
    const user = userEvent.setup();

    await user.click(await contactButton());
    const dialog = await screen.findByRole("dialog", {
      name: "Marcar contato",
    });
    expect(
      within(dialog).getByText(
        "Confirme que o vendedor já falou com Construtora Exemplo Ltda. O portal guarda a data, a hora e o seu nome, e o registro não pode ser desfeito.",
      ),
    ).toBeInTheDocument();
    await user.click(
      within(dialog).getByRole("button", { name: "Marcar contato" }),
    );

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(calls).toEqual([RISCO_ALTO_ID]);
    const row = await findRowOf("Construtora Exemplo Ltda");
    expect(
      row.getByText(
        "Contato registrado em 08/12/2026 10:30 por Fernanda Cavalcanti",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Contato com Construtora Exemplo Ltda registrado."),
    ).toBeInTheDocument();
  });

  it("sends nothing when the manager cancels", async () => {
    answerList();
    const calls = answerContact(() => HttpResponse.json(highRisk()));
    renderAt("/clientes-em-risco");
    const user = userEvent.setup();

    await user.click(await contactButton());
    await user.click(
      within(await screen.findByRole("dialog")).getByRole("button", {
        name: "Cancelar",
      }),
    );

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(calls).toEqual([]);
    expect(await contactButton()).toBeInTheDocument();
  });

  it.each([
    [
      "CONTATO_JA_REGISTRADO",
      () =>
        HttpResponse.json(contactProblem("CONTATO_JA_REGISTRADO"), {
          status: 409,
        }),
      "O contato com Construtora Exemplo Ltda já estava registrado. A lista foi atualizada.",
    ],
    [
      "RISCO_DESATUALIZADO",
      () =>
        HttpResponse.json(contactProblem("RISCO_DESATUALIZADO"), {
          status: 409,
        }),
      "O risco de Construtora Exemplo Ltda mudou com um cálculo novo. A lista foi atualizada.",
    ],
    [
      "404",
      () => HttpResponse.json({ title: "Not Found" }, { status: 404 }),
      "O risco de Construtora Exemplo Ltda mudou com um cálculo novo. A lista foi atualizada.",
    ],
  ])("explains %s and reads the list again", async (_code, answer, message) => {
    answerList();
    answerContact(answer);
    renderAt("/clientes-em-risco");
    const user = userEvent.setup();

    await user.click(await contactButton());
    await user.click(
      within(await screen.findByRole("dialog")).getByRole("button", {
        name: "Marcar contato",
      }),
    );

    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await waitFor(() => {
      expect(asked.length).toBe(2);
    });
  });

  it("keeps the dialog open on a server failure", async () => {
    answerList();
    answerContact(() => HttpResponse.json({ title: "Error" }, { status: 500 }));
    renderAt("/clientes-em-risco");
    const user = userEvent.setup();

    await user.click(await contactButton());
    const dialog = await screen.findByRole("dialog");
    await user.click(
      within(dialog).getByRole("button", { name: "Marcar contato" }),
    );

    expect(
      await within(dialog).findByText(
        "Não foi possível registrar o contato. Tente de novo.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it.each(["FINANCEIRO", "VENDEDOR"] as const)(
    "shows no contact button to %s",
    async (role) => {
      answerList();
      renderAt("/clientes-em-risco", role);

      await findTable();
      expect(
        screen.queryByRole("button", { name: /Marcar contato/ }),
      ).not.toBeInTheDocument();
    },
  );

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
});

describe("contact in the client profile", () => {
  const PROFILE_RISK: CustomerChurnRisk = {
    faixa: "ALTO",
    motivoPrincipal: "Está há 75 dias sem comprar.",
    calculadoEm: "2026-12-07T09:00:00.000Z",
  };

  function serveProfile(risco: CustomerChurnRisk | null = PROFILE_RISK) {
    server.use(
      http.get(`${API}/clientes/:id`, () =>
        HttpResponse.json(customerProfile({ id: CLIENTE_ALTO_ID, risco })),
      ),
      http.get(`${API}/pedidos`, () =>
        HttpResponse.json(customerOrderPage([])),
      ),
    );
  }

  async function findRiskCard() {
    return within(
      await screen.findByRole("region", { name: "Risco de deixar de comprar" }),
    );
  }

  it("shows the deadline and the late contact of the client", async () => {
    answerList(() => riskList([highRisk({ contatoAtrasado: true })]));
    serveProfile();
    renderAt(`/clientes/${CLIENTE_ALTO_ID}`);

    const card = await findRiskCard();
    expect(await card.findByText("Prazo: 14/12/2026")).toBeVisible();
    expect(card.getByText("Contato atrasado")).toBeVisible();
    expect(card.getByText("Contato")).toBeVisible();
    // The segment narrows the list the profile reads.
    expect(asked).toEqual([{ segmento: "Construtora" }]);
  });

  it("shows the contact recorded on the current calculation", async () => {
    answerList(() =>
      riskList([
        highRisk({
          contato: {
            em: "2026-12-08T13:30:00.000Z",
            porNome: "Fernanda Cavalcanti",
          },
        }),
      ]),
    );
    serveProfile();
    renderAt(`/clientes/${CLIENTE_ALTO_ID}`);

    const card = await findRiskCard();
    expect(
      await card.findByText(
        "Contato registrado em 08/12/2026 10:30 por Fernanda Cavalcanti",
      ),
    ).toBeVisible();
    expect(
      card.queryByRole("button", { name: /Marcar contato/ }),
    ).not.toBeInTheDocument();
  });

  it("lets the manager record the contact from the profile", async () => {
    answerList();
    const calls: string[] = [];
    server.use(
      http.post(`${API}/clientes-em-risco/:riscoId/contato`, ({ params }) => {
        calls.push(String(params.riscoId));
        return HttpResponse.json(
          highRisk({
            contato: {
              em: "2026-12-08T13:30:00.000Z",
              porNome: "Fernanda Cavalcanti",
            },
          }),
        );
      }),
    );
    serveProfile();
    renderAt(`/clientes/${CLIENTE_ALTO_ID}`);
    const user = userEvent.setup();

    const card = await findRiskCard();
    await user.click(
      await card.findByRole("button", {
        name: "Marcar contato com Construtora Exemplo Ltda",
      }),
    );
    const dialog = await screen.findByRole("dialog", {
      name: "Marcar contato",
    });
    await user.click(
      within(dialog).getByRole("button", { name: "Marcar contato" }),
    );

    expect(
      await card.findByText(
        "Contato registrado em 08/12/2026 10:30 por Fernanda Cavalcanti",
      ),
    ).toBeVisible();
    expect(calls).toEqual([RISCO_ALTO_ID]);
    expect(
      screen.getByText("Contato com Construtora Exemplo Ltda registrado."),
    ).toBeVisible();
  });

  it("shows the contact without the button to finance", async () => {
    answerList();
    serveProfile();
    renderAt(`/clientes/${CLIENTE_ALTO_ID}`, "FINANCEIRO");

    const card = await findRiskCard();
    expect(await card.findByText("Prazo: 14/12/2026")).toBeVisible();
    expect(
      card.queryByRole("button", { name: /Marcar contato/ }),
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
});
