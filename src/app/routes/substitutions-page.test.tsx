import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { delay, http, HttpResponse } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { beforeEach, describe, expect, it } from "vitest";

import { createAuthApiClient } from "@/features/auth/api/auth-api-client";
import { AuthApiClientProvider } from "@/features/auth/components/auth-api-client-provider";
import {
  inForce,
  juliana,
  patricia,
  problem,
  salespeople,
  scheduled,
  withoutEffect,
} from "@/features/vacation-substitutes/__tests__/substitution-test-data";
import type { Substitution } from "@/features/vacation-substitutes/types/substitutions";
import { env } from "@/shared/lib/env/env";
import { server } from "@/shared/testing/msw/server";

import { routes } from "../router";

const API = env.VITE_API_URL;

let itens: Substitution[] = [];
let sent: { path: string; body: unknown }[] = [];
let listReads = 0;
let salespeopleReads = 0;

type Refusal = { status: 409 | 422; codigo: string } | 500;

function refusal(answer: Refusal) {
  return answer === 500
    ? HttpResponse.json(
        { title: "Internal Server Error", status: 500 },
        { status: 500 },
      )
    : HttpResponse.json(problem(answer.status, answer.codigo), {
        status: answer.status,
      });
}

function serve({
  refuseCreate,
  refuseEnd,
}: { refuseCreate?: Refusal; refuseEnd?: Refusal } = {}) {
  server.use(
    http.get(`${API}/substituicoes`, () => {
      listReads += 1;
      return HttpResponse.json({ itens });
    }),
    http.get(`${API}/substituicoes/vendedores`, () => {
      salespeopleReads += 1;
      return HttpResponse.json(salespeople);
    }),
    http.post(`${API}/substituicoes`, async ({ request }) => {
      sent.push({ path: "/substituicoes", body: await request.json() });
      if (refuseCreate !== undefined) {
        return refusal(refuseCreate);
      }
      itens = [...itens, inForce];
      return HttpResponse.json(inForce, { status: 201 });
    }),
    http.post(`${API}/substituicoes/:id/encerrar`, ({ params }) => {
      sent.push({ path: `/${String(params.id)}/encerrar`, body: null });
      if (refuseEnd !== undefined) {
        return refusal(refuseEnd);
      }
      itens = itens.filter((each) => each.id !== params.id);
      return new HttpResponse(null, { status: 204 });
    }),
  );
}

beforeEach(() => {
  itens = [inForce, scheduled];
  sent = [];
  listReads = 0;
  salespeopleReads = 0;
});

let router: ReturnType<typeof createMemoryRouter>;

function renderAt(role = "GERENTE", path = "/substituicoes") {
  server.use(
    http.get(`${API}/auth/me`, () =>
      HttpResponse.json({
        id: "7a2b4c6d-1e3f-4a5b-8c7d-9e0f1a2b3c4d",
        nome: "Fernanda Cavalcanti",
        papel: role,
        substituicoesEmVigor: [],
      }),
    ),
  );
  router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <AuthApiClientProvider client={createAuthApiClient()}>
        <RouterProvider router={router} />
      </AuthApiClientProvider>
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

type User = ReturnType<typeof userEvent.setup>;

async function table() {
  return within(await screen.findByRole("table", { name: "Substituições" }));
}

async function openForm(user: User) {
  await user.click(
    await screen.findByRole("button", { name: "Indicar substituto" }),
  );
  const dialog = within(await screen.findByRole("dialog"));
  await dialog.findAllByRole("option", { name: "Juliana" });
  return dialog;
}

async function fillAndSend(
  user: User,
  dialog: Awaited<ReturnType<typeof openForm>>,
  { inicio = "2026-12-10", fim = "2026-12-11" } = {},
) {
  await user.selectOptions(dialog.getByLabelText("Vendedor"), patricia.id);
  await user.selectOptions(dialog.getByLabelText("Substituto"), juliana.id);
  await user.type(dialog.getByLabelText("Início"), inicio);
  await user.type(dialog.getByLabelText("Fim"), fim);
  await user.click(dialog.getByRole("button", { name: "Indicar substituto" }));
}

async function askToEnd(user: User) {
  const rows = await table();
  await user.click(
    rows.getByRole("button", {
      name: "Encerrar a substituição de Patrícia por Juliana",
    }),
  );
  return rows;
}

describe("substitutions screen", () => {
  it("lists substitutions in the order of the API", async () => {
    serve();
    renderAt();

    const rows = (await table()).getAllByRole("row").slice(1);

    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveTextContent("Patrícia");
    expect(rows[0]).toHaveTextContent("Juliana");
    expect(rows[0]).toHaveTextContent("10/12/2026 a 11/12/2026");
    expect(rows[0]).toHaveTextContent("Em vigor");
    expect(rows[1]).toHaveTextContent("04/01/2027 a 15/01/2027");
    expect(rows[1]).toHaveTextContent("Agendada");
  });

  it.each([
    ["VENDEDOR_INATIVO", "O acesso de Patrícia foi desativado."],
    ["VENDEDOR_NAO_E_VENDEDOR", "Patrícia deixou o papel de vendedor."],
    ["VENDEDOR_SEM_CODIGO", "Patrícia está sem o código de vendedor do ERP."],
    ["SUBSTITUTO_INATIVO", "O acesso de Juliana foi desativado."],
    ["SUBSTITUTO_NAO_E_VENDEDOR", "Juliana deixou o papel de vendedor."],
  ] as const)(
    "shows a substitution without effect for %s and keeps Encerrar",
    async (motivoSemEfeito, reason) => {
      itens = [{ ...withoutEffect, motivoSemEfeito }];
      serve();
      renderAt();

      const [row] = (await table()).getAllByRole("row").slice(1);

      expect(row).toHaveTextContent("Sem efeito");
      expect(row).toHaveTextContent(reason);
      expect(
        within(row!).getByRole("button", {
          name: "Encerrar a substituição de Patrícia por Juliana",
        }),
      ).toBeEnabled();
    },
  );

  // Sprint 3 rule: every list pages, 25 per page in the browser.
  describe("paging", () => {
    function many(count: number): Substitution[] {
      return Array.from({ length: count }, (_, index) => ({
        ...scheduled,
        id: `00000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
        substituto: { ...patricia, nome: `Pessoa ${String(index + 1)}` },
      }));
    }

    function address() {
      return `${router.state.location.pathname}${router.state.location.search}`;
    }

    it("shows 25 substitutions per page with the page in the address", async () => {
      itens = many(26);
      serve();
      const user = renderAt();

      expect((await table()).getAllByRole("row").slice(1)).toHaveLength(25);
      await user.click(
        within(screen.getByRole("navigation", { name: "Paginação" })).getByRole(
          "link",
          { name: "Próxima" },
        ),
      );

      await waitFor(() => {
        expect(address()).toBe("/substituicoes?pagina=2");
      });
      const rows = (await table()).getAllByRole("row").slice(1);
      expect(rows).toHaveLength(1);
      expect(rows[0]).toHaveTextContent("Pessoa 26");
    });

    it("shows the last page for a page past it and moves the address there", async () => {
      itens = many(26);
      serve();
      renderAt("GERENTE", "/substituicoes?pagina=9");

      expect((await table()).getByText("Pessoa 26")).toBeVisible();
      await waitFor(() => {
        expect(address()).toBe("/substituicoes?pagina=2");
      });
    });
  });

  it("is in the menu of the sales manager", async () => {
    serve();
    renderAt();

    expect(
      await screen.findByRole("link", { name: "Substituições" }),
    ).toHaveAttribute("aria-current", "page");
  });

  it.each(["VENDEDOR", "FINANCEIRO", "ADMINISTRADOR"])(
    "denies %s without asking for substitutions",
    async (role) => {
      serve();
      renderAt(role);

      expect(
        await screen.findByText("Você não tem acesso a esta página"),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("link", { name: "Substituições" }),
      ).not.toBeInTheDocument();
      expect(listReads).toBe(0);
    },
  );

  it("shows loading, then the empty state", async () => {
    server.use(
      http.get(`${API}/substituicoes`, async () => {
        await delay(50);
        return HttpResponse.json({ itens: [] });
      }),
    );
    renderAt();

    expect(
      await screen.findByText("Carregando substituições…"),
    ).toBeInTheDocument();
    expect(
      await screen.findByText("Nenhuma substituição em vigor ou agendada."),
    ).toBeInTheDocument();
  });

  it("offers to try again after a failure", async () => {
    server.use(http.get(`${API}/substituicoes`, () => refusal(500)));
    const user = renderAt();

    expect(
      await screen.findByText("Não foi possível carregar as substituições."),
    ).toBeInTheDocument();

    serve();
    await user.click(screen.getByRole("button", { name: "Tentar de novo" }));

    expect((await table()).getAllByRole("row")).toHaveLength(3);
  });

  it("creates a substitution and reads the list again", async () => {
    itens = [];
    serve();
    const user = renderAt();
    const dialog = await openForm(user);

    await fillAndSend(user, dialog);

    expect((await table()).getByText("Em vigor")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(sent).toEqual([
      {
        path: "/substituicoes",
        body: {
          vendedorId: patricia.id,
          substitutoId: juliana.id,
          inicio: "2026-12-10",
          fim: "2026-12-11",
        },
      },
    ]);
  });

  it("asks for every field before sending", async () => {
    serve();
    const user = renderAt();
    const dialog = await openForm(user);

    await user.click(
      dialog.getByRole("button", { name: "Indicar substituto" }),
    );

    expect(dialog.getByLabelText("Vendedor")).toHaveAccessibleDescription(
      "Escolha o vendedor.",
    );
    expect(dialog.getByLabelText("Substituto")).toHaveAccessibleDescription(
      "Escolha o substituto.",
    );
    expect(dialog.getByLabelText("Início")).toHaveAccessibleDescription(
      "Informe o início.",
    );
    expect(dialog.getByLabelText("Fim")).toHaveAccessibleDescription(
      "Informe o fim.",
    );
    expect(sent).toEqual([]);
  });

  it("cannot send while the salespeople failed to load", async () => {
    serve();
    server.use(http.get(`${API}/substituicoes/vendedores`, () => refusal(500)));
    const user = renderAt();
    await user.click(
      await screen.findByRole("button", { name: "Indicar substituto" }),
    );
    const dialog = within(await screen.findByRole("dialog"));

    expect(
      await dialog.findByText("Não foi possível carregar os vendedores."),
    ).toBeInTheDocument();
    expect(
      dialog.getByRole("button", { name: "Tentar de novo" }),
    ).toBeInTheDocument();
    expect(
      dialog.getByRole("button", { name: "Indicar substituto" }),
    ).toBeDisabled();
  });

  it.each([
    [
      422,
      "MESMO_VENDEDOR",
      "Substituto",
      "O substituto precisa ser outra pessoa.",
    ],
    [422, "PERIODO_INVALIDO", "Início", "O início não pode ser antes de hoje."],
    [
      409,
      "SUBSTITUICAO_SOBREPOSTA",
      "Início",
      "Este vendedor já tem uma substituição nesse período. Escolha outras datas ou encerre a outra.",
    ],
  ] as const)(
    "explains %i %s next to the field",
    async (status, codigo, field, message) => {
      serve({ refuseCreate: { status, codigo } });
      const user = renderAt();
      const dialog = await openForm(user);

      await fillAndSend(user, dialog);

      await waitFor(() => {
        expect(dialog.getByLabelText(field)).toHaveAccessibleDescription(
          message,
        );
      });
      expect(
        screen.queryByText("English detail for developers."),
      ).not.toBeInTheDocument();
    },
  );

  it("explains a last day before the first one next to the last day", async () => {
    serve({ refuseCreate: { status: 422, codigo: "PERIODO_INVALIDO" } });
    const user = renderAt();
    const dialog = await openForm(user);

    await fillAndSend(user, dialog, {
      inicio: "2026-12-11",
      fim: "2026-12-10",
    });

    await waitFor(() => {
      expect(dialog.getByLabelText("Fim")).toHaveAccessibleDescription(
        "O fim não pode ser antes do início.",
      );
    });
  });

  it("marks both salespeople for VENDEDOR_INVALIDO and reads them again", async () => {
    serve({ refuseCreate: { status: 422, codigo: "VENDEDOR_INVALIDO" } });
    const user = renderAt();
    const dialog = await openForm(user);

    await fillAndSend(user, dialog);

    const message =
      "O vendedor ou o substituto não é um vendedor ativo com código no ERP. Escolha de novo.";
    await waitFor(() => {
      expect(dialog.getByLabelText("Vendedor")).toHaveAccessibleDescription(
        message,
      );
    });
    expect(dialog.getByLabelText("Substituto")).toHaveAccessibleDescription(
      message,
    );
    await waitFor(() => expect(salespeopleReads).toBe(2));
  });

  it("keeps the form after another failure and reads the list again", async () => {
    serve({ refuseCreate: 500 });
    const user = renderAt();
    const dialog = await openForm(user);

    await fillAndSend(user, dialog);

    expect(
      await dialog.findByText(
        "Não foi possível indicar o substituto. Confira a lista e tente de novo.",
      ),
    ).toBeInTheDocument();
    expect(dialog.getByLabelText("Início")).toHaveValue("2026-12-10");
    await waitFor(() => expect(listReads).toBe(2));
  });

  it("ends only after the confirmation on the screen", async () => {
    serve();
    const user = renderAt();
    const rows = await askToEnd(user);

    expect(
      rows.getByText(
        "Encerrar agora? Juliana deixa de ver os clientes de Patrícia.",
      ),
    ).toBeInTheDocument();
    expect(sent).toEqual([]);

    await user.click(
      rows.getByRole("button", { name: "Confirmar encerramento" }),
    );

    await waitFor(() =>
      expect(screen.queryByText("Em vigor")).not.toBeInTheDocument(),
    );
    expect(sent).toEqual([{ path: `/${inForce.id}/encerrar`, body: null }]);
    expect(screen.getByText("Substituição encerrada.")).toBeInTheDocument();
  });

  it("sends nothing when cancelled", async () => {
    serve();
    const user = renderAt();
    const rows = await askToEnd(user);

    await user.click(rows.getByRole("button", { name: "Cancelar" }));

    expect(
      rows.queryByRole("button", { name: "Confirmar encerramento" }),
    ).not.toBeInTheDocument();
    expect(sent).toEqual([]);
  });

  it("explains SUBSTITUICAO_ENCERRADA and reads the list again", async () => {
    serve({ refuseEnd: { status: 409, codigo: "SUBSTITUICAO_ENCERRADA" } });
    const user = renderAt();
    const rows = await askToEnd(user);

    await user.click(
      rows.getByRole("button", { name: "Confirmar encerramento" }),
    );

    expect(
      await screen.findByText(
        "Essa substituição já tinha sido encerrada. A lista foi atualizada.",
      ),
    ).toBeInTheDocument();
    await waitFor(() => expect(listReads).toBe(2));
  });

  it("keeps the confirmation after another failure", async () => {
    serve({ refuseEnd: 500 });
    const user = renderAt();
    const rows = await askToEnd(user);

    await user.click(
      rows.getByRole("button", { name: "Confirmar encerramento" }),
    );

    expect(
      await rows.findByText("Não foi possível encerrar. Tente de novo."),
    ).toBeInTheDocument();
    expect(
      rows.getByRole("button", { name: "Confirmar encerramento" }),
    ).toBeEnabled();
  });
});
