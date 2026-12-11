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
  currentContact,
  highRisk,
  mediumRisk,
  riskList,
} from "@/features/churn-risk/__tests__/churn-risk-test-data";
import type { ChurnRiskList } from "@/features/churn-risk/types/churn-risk";
import { customerPage } from "@/features/customers/__tests__/customer-test-data";
import { env } from "@/shared/lib/env/env";
import { server } from "@/shared/testing/msw/server";

import { routes } from "../router";

// E02 (US-028): the high-risk clients of the salesperson's own portfolio on
// their initial page, /clientes, against the S3T05 contract (backend PR #48,
// commit 948f349) with the DistriLux answer to question 20 (backend PR #62,
// commit 94ac0d0), simulated with MSW.

const API = env.VITE_API_URL;

type Role = "VENDEDOR" | "GERENTE" | "FINANCEIRO";

const NAMES: Record<Role, string> = {
  VENDEDOR: "Patrícia Lins",
  GERENTE: "Fernanda Cavalcanti",
  FINANCEIRO: "Sérgio Barros",
};

const PORTFOLIO_SHOWN = "Mostrando só a sua carteira (2 clientes).";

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
  server.use(
    http.get(`${API}/clientes`, () => HttpResponse.json(customerPage())),
  );
});

function renderAt(path: string, role: Role = "VENDEDOR") {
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

async function findBlock() {
  return within(
    await screen.findByRole("region", { name: "Clientes em risco" }),
  );
}

// The entries of the block, once the list arrived.
async function findEntries() {
  const block = await findBlock();
  const list = await block.findByRole("list", {
    name: "Clientes da sua carteira em risco alto",
  });
  return within(list).getAllByRole("listitem");
}

async function findEntryOf(name: string) {
  const entries = await findEntries();
  const entry = entries.find((candidate) =>
    within(candidate).queryByRole("link", { name }),
  );
  if (!entry) {
    throw new Error(`No entry for ${name}`);
  }
  return within(entry);
}

describe("salesperson's high-risk block on the client list", () => {
  it("shows only the high band of the latest calculation", async () => {
    answerList();
    renderAt("/clientes");

    const block = await findBlock();
    expect(
      block.getByRole("heading", { level: 2, name: "Clientes em risco" }),
    ).toBeInTheDocument();
    expect(
      block.getByText(
        "Clientes da sua carteira com risco alto de deixar de comprar.",
      ),
    ).toBeInTheDocument();
    expect(
      await block.findByText("Calculado em 07/12/2026 06:00"),
    ).toBeInTheDocument();
    const entries = await findEntries();
    expect(entries).toHaveLength(1);
    expect(
      block.queryByRole("link", { name: "Elétrica Exemplo Ltda" }),
    ).not.toBeInTheDocument();
  });

  it("asks for the session's portfolio without parameters", async () => {
    answerList();
    renderAt("/clientes");

    await findEntries();
    expect(asked).toEqual([{}]);
  });

  it("keeps the order the server sends", async () => {
    answerList(() =>
      riskList([
        highRisk({
          riscoId: "019a0000-0000-7000-8000-000000000201",
          cliente: {
            id: "019a0000-0000-7000-8000-000000000301",
            codigoErp: "C9010",
            razaoSocial: "Zeta Instalações Ltda",
            segmento: "Instaladora",
          },
        }),
        mediumRisk(),
        highRisk(),
      ]),
    );
    renderAt("/clientes");

    const entries = await findEntries();
    expect(
      entries.map((entry) => within(entry).getByRole("link").textContent),
    ).toEqual(["Zeta Instalações Ltda", "Construtora Exemplo Ltda"]);
  });

  it("links each client to its profile, with the main reason", async () => {
    answerList();
    const router = renderAt("/clientes");

    const entry = await findEntryOf("Construtora Exemplo Ltda");
    expect(entry.getByText("Está há 75 dias sem comprar.")).toBeInTheDocument();

    await userEvent
      .setup()
      .click(entry.getByRole("link", { name: "Construtora Exemplo Ltda" }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe(
        `/clientes/${CLIENTE_ALTO_ID}`,
      );
    });
  });

  it("links to the full list", async () => {
    answerList();
    const router = renderAt("/clientes");

    const block = await findBlock();
    await findEntries();
    await userEvent
      .setup()
      .click(
        block.getByRole("link", { name: "Ver todos os clientes em risco" }),
      );

    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/clientes-em-risco");
    });
  });

  it("keeps the client list and its search", async () => {
    answerList();
    renderAt("/clientes");

    expect(await screen.findByText(PORTFOLIO_SHOWN)).toBeInTheDocument();
    expect(
      screen.getByRole("searchbox", {
        name: "Buscar por nome, código ou CNPJ (com ou sem pontuação)",
      }),
    ).toBeInTheDocument();
    await findEntries();
  });
});

// PM, 11/12: one line per client, the first five, and "Ver mais".
describe("compact salesperson's block", () => {
  function highRisks(count: number) {
    return Array.from({ length: count }, (_, index) => {
      const n = String(index + 1).padStart(3, "0");
      return highRisk({
        riscoId: `019a0000-0000-7000-8000-000000000${n}`,
        cliente: {
          id: `019a0000-0000-7000-8000-000000001${n}`,
          codigoErp: `C9${n}`,
          razaoSocial: `Cliente ${String(index + 1)} Ltda`,
          segmento: "Construtora",
        },
      });
    });
  }

  function names(entries: HTMLElement[]) {
    return entries.map((entry) => within(entry).getByRole("link").textContent);
  }

  it("shows the first five clients and how many more there are", async () => {
    answerList(() => riskList(highRisks(7)));
    renderAt("/clientes");

    const entries = await findEntries();
    expect(names(entries)).toEqual([
      "Cliente 1 Ltda",
      "Cliente 2 Ltda",
      "Cliente 3 Ltda",
      "Cliente 4 Ltda",
      "Cliente 5 Ltda",
    ]);
    expect(
      (await findBlock()).getByRole("button", { name: "Ver mais 2 casos" }),
    ).toBeVisible();
  });

  it("shows the other cases with the focus on the sixth, then fewer again", async () => {
    const user = userEvent.setup();
    answerList(() => riskList(highRisks(7)));
    renderAt("/clientes");
    const block = await findBlock();
    await findEntries();

    await user.click(block.getByRole("button", { name: "Ver mais 2 casos" }));

    expect(names(await findEntries())).toHaveLength(7);
    expect(block.getByRole("link", { name: "Cliente 6 Ltda" })).toHaveFocus();
    await user.click(block.getByRole("button", { name: "Ver menos" }));
    expect(names(await findEntries())).toHaveLength(5);
  });

  it.each([
    [5, null],
    [6, "Ver mais 1 caso"],
  ])("with %s clients shows %s", async (count, label) => {
    answerList(() => riskList(highRisks(count)));
    renderAt("/clientes");

    expect(await findEntries()).toHaveLength(5);
    const block = await findBlock();
    if (label === null) {
      expect(
        block.queryByRole("button", { name: /Ver mais/ }),
      ).not.toBeInTheDocument();
    } else {
      expect(block.getByRole("button", { name: label })).toBeVisible();
    }
  });

  it("keeps the full reason as the title of the line's reason", async () => {
    answerList();
    renderAt("/clientes");

    const entry = await findEntryOf("Construtora Exemplo Ltda");
    expect(entry.getByText("Está há 75 dias sem comprar.")).toHaveAttribute(
      "title",
      "Está há 75 dias sem comprar.",
    );
  });
});

describe("contact state in the salesperson's block", () => {
  it("shows the deadline of a contact still on time", async () => {
    answerList();
    renderAt("/clientes");

    const entry = await findEntryOf("Construtora Exemplo Ltda");
    expect(entry.getByText("Contato até 09/12/2026")).toBeInTheDocument();
    expect(entry.queryByText("Contato atrasado")).not.toBeInTheDocument();
  });

  it("shows a late contact without the deadline", async () => {
    answerList(() =>
      riskList([
        highRisk({ prazoContato: "2026-12-04", contatoAtrasado: true }),
      ]),
    );
    renderAt("/clientes");

    const entry = await findEntryOf("Construtora Exemplo Ltda");
    expect(entry.getByText("Contato atrasado")).toBeInTheDocument();
    expect(entry.queryByText(/Contato até/)).not.toBeInTheDocument();
  });

  it("shows the date and the result of a contact recorded on this calculation", async () => {
    answerList(() =>
      riskList([
        highRisk({ contato: currentContact({ resultado: "SEM_RESPOSTA" }) }),
      ]),
    );
    renderAt("/clientes");

    const entry = await findEntryOf("Construtora Exemplo Ltda");
    expect(
      entry.getByText("Contato em 08/12/2026: Não atendeu"),
    ).toBeInTheDocument();
    expect(entry.queryByText(/Contato até/)).not.toBeInTheDocument();
    expect(entry.queryByText("Contato atrasado")).not.toBeInTheDocument();
    expect(
      entry.queryByRole("button", { name: /Registrar contato/ }),
    ).not.toBeInTheDocument();
  });

  it("shows only the date of a contact recorded before the result existed", async () => {
    answerList(() =>
      riskList([
        highRisk({
          contato: currentContact({ resultado: null, proximaAcao: null }),
        }),
      ]),
    );
    renderAt("/clientes");

    const entry = await findEntryOf("Construtora Exemplo Ltda");
    expect(entry.getByText("Contato em 08/12/2026")).toBeInTheDocument();
  });

  it("keeps the deadline when the contact is from an earlier calculation", async () => {
    answerList(() =>
      riskList([
        highRisk({
          // 10:30 of 20/11/2026 in Recife, before the calculation.
          contato: currentContact({ em: "2026-11-20T13:30:00.000Z" }),
        }),
      ]),
    );
    renderAt("/clientes");

    const entry = await findEntryOf("Construtora Exemplo Ltda");
    expect(entry.getByText("Contato até 09/12/2026")).toBeInTheDocument();
    expect(entry.queryByText(/^Contato em/)).not.toBeInTheDocument();
  });
});

describe("recording the contact from the salesperson's block", () => {
  function answerContact(answer: () => Response) {
    const calls: { riscoId: string; body: unknown }[] = [];
    server.use(
      http.post(
        `${API}/clientes-em-risco/:riscoId/contato`,
        async ({ params, request }) => {
          calls.push({
            riscoId: String(params.riscoId),
            body: await request.json(),
          });
          return answer();
        },
      ),
    );
    return calls;
  }

  async function record(entry: Awaited<ReturnType<typeof findEntryOf>>) {
    const user = userEvent.setup();
    await user.click(
      entry.getByRole("button", {
        name: "Registrar contato com Construtora Exemplo Ltda",
      }),
    );
    const dialog = within(
      await screen.findByRole("dialog", { name: "Registrar contato" }),
    );
    await user.selectOptions(
      dialog.getByRole("combobox", { name: "Resultado" }),
      "Cliente perdido",
    );
    await user.type(
      dialog.getByRole("textbox", { name: "Próxima ação" }),
      "Fechou com outro distribuidor.",
    );
    await user.click(dialog.getByRole("button", { name: "Registrar contato" }));
  }

  it("records the result and the next action and shows them in place of the deadline", async () => {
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
    renderAt("/clientes");

    await record(await findEntryOf("Construtora Exemplo Ltda"));

    const entry = await findEntryOf("Construtora Exemplo Ltda");
    const recorded = await entry.findByText(
      "Contato em 08/12/2026: Cliente perdido",
    );
    await waitFor(() => {
      expect(recorded).toHaveFocus();
    });
    expect(entry.queryByText(/Contato até/)).not.toBeInTheDocument();
    expect(calls).toEqual([
      {
        riscoId: RISCO_ALTO_ID,
        body: {
          resultado: "CLIENTE_PERDIDO",
          proximaAcao: "Fechou com outro distribuidor.",
        },
      },
    ]);
    expect(
      (await findBlock()).getByText(
        "Contato com Construtora Exemplo Ltda registrado.",
      ),
    ).toBeVisible();
  });

  it.each([
    ["CONTATO_JA_REGISTRADO", "O contato deste cliente já foi registrado."],
    ["RISCO_DESATUALIZADO", "O risco foi recalculado. Atualize a lista."],
  ] as const)(
    "explains %s and reads the list again",
    async (codigo, message) => {
      answerList();
      answerContact(() =>
        HttpResponse.json(contactProblem(codigo), { status: 409 }),
      );
      renderAt("/clientes");

      await record(await findEntryOf("Construtora Exemplo Ltda"));

      expect(await (await findBlock()).findByText(message)).toBeVisible();
      await waitFor(() => {
        expect(asked.length).toBe(2);
      });
    },
  );
});

describe("refused contact of the last high-risk client", () => {
  it("keeps the block with the message when the list read again has no high-risk client", async () => {
    let first = true;
    answerList(() => {
      const list = first ? riskList() : riskList([mediumRisk()]);
      first = false;
      return list;
    });
    server.use(
      http.post(`${API}/clientes-em-risco/:riscoId/contato`, () =>
        HttpResponse.json(contactProblem("RISCO_DESATUALIZADO"), {
          status: 409,
        }),
      ),
    );
    renderAt("/clientes");
    const user = userEvent.setup();

    const entry = await findEntryOf("Construtora Exemplo Ltda");
    await user.click(
      entry.getByRole("button", {
        name: "Registrar contato com Construtora Exemplo Ltda",
      }),
    );
    const dialog = within(
      await screen.findByRole("dialog", { name: "Registrar contato" }),
    );
    await user.selectOptions(
      dialog.getByRole("combobox", { name: "Resultado" }),
      "Não atendeu",
    );
    await user.type(
      dialog.getByRole("textbox", { name: "Próxima ação" }),
      "Ligar amanhã.",
    );
    await user.click(dialog.getByRole("button", { name: "Registrar contato" }));

    await waitFor(() => {
      expect(asked).toHaveLength(2);
    });
    const block = await findBlock();
    const notice = await block.findByText(
      "O risco foi recalculado. Atualize a lista.",
    );
    await waitFor(() => {
      expect(
        block.queryByRole("link", { name: "Construtora Exemplo Ltda" }),
      ).not.toBeInTheDocument();
    });
    expect(notice).toBeVisible();
    expect(notice.closest("[tabindex]")).toHaveFocus();
    expect(
      block.queryByText("Nenhum cliente da sua carteira em risco alto."),
    ).not.toBeInTheDocument();
  });
});

describe("states of the salesperson's block", () => {
  it("shows a loading text while the list loads", async () => {
    server.use(
      http.get(`${API}/clientes-em-risco`, async () => {
        await delay("infinite");
        return HttpResponse.json(riskList());
      }),
    );
    renderAt("/clientes");

    const block = await findBlock();
    expect(block.getByRole("status")).toHaveTextContent(
      "Carregando clientes em risco…",
    );
  });

  it("shows no block when no client of the portfolio is at high risk", async () => {
    answerList(() => riskList([mediumRisk()]));
    renderAt("/clientes");

    expect(await screen.findByText(PORTFOLIO_SHOWN)).toBeInTheDocument();
    await waitFor(() => {
      expect(asked).toHaveLength(1);
    });
    await waitFor(() => {
      expect(
        screen.queryByRole("region", { name: "Clientes em risco" }),
      ).not.toBeInTheDocument();
    });
    expect(
      screen.queryByText("Nenhum cliente da sua carteira em risco alto."),
    ).not.toBeInTheDocument();
  });

  it("shows no block before the first calculation", async () => {
    answerList(() => riskList([], { calculadoEm: null }));
    renderAt("/clientes");

    expect(await screen.findByText(PORTFOLIO_SHOWN)).toBeInTheDocument();
    await waitFor(() => {
      expect(asked).toHaveLength(1);
    });
    await waitFor(() => {
      expect(
        screen.queryByRole("region", { name: "Clientes em risco" }),
      ).not.toBeInTheDocument();
    });
  });

  it("explains a failure, keeps the client list and tries again", async () => {
    let fail = true;
    answerList(() =>
      fail
        ? HttpResponse.json(
            { title: "Server Error", status: 500, detail: "Failed." },
            { status: 500 },
          )
        : riskList(),
    );
    renderAt("/clientes");

    const block = await findBlock();
    expect(
      await block.findByText("Não foi possível carregar os clientes em risco."),
    ).toBeInTheDocument();
    expect(await screen.findByText(PORTFOLIO_SHOWN)).toBeInTheDocument();

    fail = false;
    await userEvent
      .setup()
      .click(block.getByRole("button", { name: "Tentar de novo" }));

    expect(await findEntryOf("Construtora Exemplo Ltda")).toBeTruthy();
  });
});

describe("client list of the all-portfolio roles", () => {
  it.each(["GERENTE", "FINANCEIRO"] as const)(
    "%s sees no block and asks for no risk",
    async (role) => {
      answerList();
      renderAt("/clientes", role);

      expect(
        await screen.findByRole("heading", { level: 1, name: "Clientes" }),
      ).toBeInTheDocument();
      // The table and the phone cards show the same clients.
      expect(
        await screen.findAllByRole("link", {
          name: "Construtora Exemplo Ltda",
        }),
      ).not.toHaveLength(0);
      expect(
        screen.queryByRole("region", { name: "Clientes em risco" }),
      ).not.toBeInTheDocument();
      expect(asked).toEqual([]);
    },
  );
});
