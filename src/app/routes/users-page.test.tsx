import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { delay, http, HttpResponse } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { beforeEach, describe, expect, it } from "vitest";

import { createAuthApiClient } from "@/features/auth/api/auth-api-client";
import { AuthApiClientProvider } from "@/features/auth/components/auth-api-client-provider";
import {
  ADMIN_ID,
  administrator,
  erpSalespeople,
  inactiveManager,
  problem,
  seller,
  user,
} from "@/features/users/__tests__/user-test-data";
import type { ProblemCode } from "@/features/users/__tests__/user-test-data";
import type { ErpSalesperson, User } from "@/features/users/types/users";
import { env } from "@/shared/lib/env/env";
import { server } from "@/shared/testing/msw/server";

import { routes } from "../router";

const API = env.VITE_API_URL;

type Role = "VENDEDOR" | "GERENTE" | "FINANCEIRO" | "ADMINISTRADOR";

type Sent = { method: string; path: string; body: unknown };

// The users the fake server keeps, every write it received, and how many
// times each list was asked for.
let users: User[] = [];
let sent: Sent[] = [];
let listReads = 0;
let salespeopleReads = 0;
let queryClient: QueryClient;

// Answers the users routes like the server, keeping the users in `users`.
// `refuse` answers every write with that code instead.
function serveUsers({
  salespeople = erpSalespeople,
  refuse,
}: {
  salespeople?: ErpSalesperson[] | Response;
  refuse?: ProblemCode | 500;
} = {}) {
  function refusal() {
    if (refuse === undefined) {
      return null;
    }
    if (refuse === 500) {
      return HttpResponse.json(
        { title: "Internal Server Error", status: 500 },
        { status: 500 },
      );
    }
    const { status, body } = problem(refuse);
    return HttpResponse.json(body, { status });
  }

  server.use(
    http.get(`${API}/users`, () => {
      listReads += 1;
      return HttpResponse.json(users);
    }),
    http.get(`${API}/users/vendedores-erp`, () => {
      salespeopleReads += 1;
      return salespeople instanceof Response
        ? salespeople
        : HttpResponse.json(salespeople);
    }),
    http.post(`${API}/users`, async ({ request }) => {
      const body = (await request.json()) as Record<string, unknown>;
      sent.push({ method: "POST", path: "/users", body });
      const refused = refusal();
      if (refused) {
        return refused;
      }
      const created = user({
        id: "0a1b2c3d-4e5f-4a6b-8c7d-8e9f0a1b2c3d",
        nome: body.nome as string,
        email: body.email as string,
        papel: body.papel as User["papel"],
        codigoVendedor: (body.codigoVendedor as string | undefined) ?? null,
      });
      users = [...users, created];
      return HttpResponse.json(created, { status: 201 });
    }),
    http.patch(`${API}/users/:id`, async ({ request, params }) => {
      const body = (await request.json()) as Partial<User>;
      sent.push({ method: "PATCH", path: `/users/${String(params.id)}`, body });
      const refused = refusal();
      if (refused) {
        return refused;
      }
      users = users.map((each) =>
        each.id === params.id ? { ...each, ...body } : each,
      );
      return HttpResponse.json(users.find((each) => each.id === params.id));
    }),
    http.post(
      `${API}/users/:id/redefinir-senha`,
      async ({ request, params }) => {
        const body = await request.json();
        sent.push({
          method: "POST",
          path: `/users/${String(params.id)}/redefinir-senha`,
          body,
        });
        return refuse === undefined
          ? new HttpResponse(null, { status: 204 })
          : HttpResponse.json(
              { title: "Internal Server Error", status: 500 },
              { status: 500 },
            );
      },
    ),
  );
}

beforeEach(() => {
  users = [administrator, seller, inactiveManager];
  sent = [];
  listReads = 0;
  salespeopleReads = 0;
});

function renderAt(path: string, role: Role = "ADMINISTRADOR") {
  server.use(
    http.get(`${API}/auth/me`, () =>
      HttpResponse.json({ id: ADMIN_ID, nome: "Lucas Moura", papel: role }),
    ),
  );
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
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

// The table and the phone cards show the same users; the table is enough.
async function table() {
  return within(await screen.findByRole("table"));
}

async function rowOf(name: string) {
  return within((await table()).getByRole("row", { name: new RegExp(name) }));
}

async function openRegistration(user: ReturnType<typeof userEvent.setup>) {
  await user.click(
    await screen.findByRole("button", { name: "Cadastrar usuário" }),
  );
  return within(screen.getByRole("dialog", { name: "Cadastrar usuário" }));
}

async function fillRegistration(
  user: ReturnType<typeof userEvent.setup>,
  dialog: ReturnType<typeof within>,
  {
    nome = "Juliana Freitas",
    email = "juliana@distrilux.test",
    papel = "Vendedor",
    senha = "senha-inicial",
  } = {},
) {
  if (nome) {
    await user.type(dialog.getByRole("textbox", { name: "Nome" }), nome);
  }
  if (email) {
    await user.type(dialog.getByRole("textbox", { name: "E-mail" }), email);
  }
  await user.selectOptions(
    dialog.getByRole("combobox", { name: "Papel" }),
    papel,
  );
  if (senha) {
    await user.type(dialog.getByLabelText("Senha inicial"), senha);
  }
}

// The variables of every mutation the query client still holds.
function heldMutationVariables() {
  return JSON.stringify(
    queryClient
      .getMutationCache()
      .getAll()
      .map((mutation) => mutation.state.variables),
  );
}

describe("users page", () => {
  it("shows the title, the text, and each user with role, ERP salesperson, and situation", async () => {
    serveUsers();
    renderAt("/usuarios");

    expect(
      await screen.findByRole("heading", { level: 1, name: "Usuários" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Não há autocadastro. Cada vendedor é ligado ao vendedor do ERP, que define a carteira.",
      ),
    ).toBeVisible();
    const list = await table();
    expect(
      list.getAllByRole("columnheader").map((cell) => cell.textContent),
    ).toEqual([
      "Nome",
      "E-mail",
      "Papel",
      "Vendedor no ERP",
      "Situação",
      "Ações",
    ]);
    const sellerRow = await rowOf("patricia@distrilux.test");
    expect(sellerRow.getByText("Vendedor")).toBeVisible();
    expect(sellerRow.getAllByText("Patrícia Lins")).toHaveLength(2);
    expect(sellerRow.getByText("Ativo")).toBeVisible();
    const managerRow = await rowOf("fernanda@distrilux.test");
    expect(managerRow.getByText("Gerente comercial")).toBeVisible();
    expect(managerRow.getByText("—")).toBeVisible();
    expect(managerRow.getByText("Inativo")).toBeVisible();
    expect(
      (await rowOf("lucas@distrilux.test")).getByText("Administrador"),
    ).toBeVisible();
  });

  it.each(["VENDEDOR", "GERENTE", "FINANCEIRO"] as const)(
    "denies the page to %s without asking for the users",
    async (role) => {
      serveUsers();
      renderAt("/usuarios", role);

      expect(
        await screen.findByText("Você não tem acesso a esta página"),
      ).toBeVisible();
      expect(listReads).toBe(0);
    },
  );

  describe("pages and states", () => {
    beforeEach(() => {
      users = Array.from({ length: 30 }, (_, index) => {
        const number = String(index + 1).padStart(2, "0");
        return user({
          id: `00000000-0000-4000-8000-0000000000${number}`,
          nome: `Pessoa ${number}`,
          email: `pessoa${number}@distrilux.test`,
          papel: "FINANCEIRO",
          codigoVendedor: null,
        });
      });
    });

    it("shows 25 users per page with the page in the address", async () => {
      serveUsers();
      const router = renderAt("/usuarios");
      const user = userEvent.setup({ delay: null });

      expect((await table()).getAllByRole("row")).toHaveLength(26);
      await user.click(
        within(screen.getByRole("navigation", { name: "Paginação" })).getByRole(
          "link",
          { name: "Próxima" },
        ),
      );

      await waitFor(() => {
        expect(address(router)).toBe("/usuarios?pagina=2");
      });
      const rows = (await table()).getAllByRole("row").slice(1);
      expect(rows).toHaveLength(5);
      expect(within(rows[0]).getByText("Pessoa 26")).toBeVisible();
    });

    it("shows the last page for a page past it and moves the address there", async () => {
      serveUsers();
      const router = renderAt("/usuarios?pagina=9");

      expect((await table()).getByText("Pessoa 30")).toBeVisible();
      await waitFor(() => {
        expect(address(router)).toBe("/usuarios?pagina=2");
      });
    });

    it("reads an invalid page as the first", async () => {
      serveUsers();
      renderAt("/usuarios?pagina=abc");

      expect((await table()).getByText("Pessoa 01")).toBeVisible();
    });
  });

  it("shows the loading state", async () => {
    server.use(
      http.get(`${API}/users`, async () => {
        await delay("infinite");
        return HttpResponse.json([]);
      }),
    );
    renderAt("/usuarios");

    expect(await screen.findByText("Carregando usuários…")).toBeInTheDocument();
  });

  it("shows the error and asks again on Tentar de novo", async () => {
    let fail = true;
    server.use(
      http.get(`${API}/users`, () =>
        fail
          ? HttpResponse.json({ status: 500 }, { status: 500 })
          : HttpResponse.json([seller]),
      ),
    );
    renderAt("/usuarios");
    const user = userEvent.setup({ delay: null });

    expect(
      await screen.findByText(
        "Não foi possível carregar os usuários. Tente de novo.",
      ),
    ).toBeVisible();
    fail = false;
    await user.click(screen.getByRole("button", { name: "Tentar de novo" }));

    expect((await table()).getByText("patricia@distrilux.test")).toBeVisible();
  });

  it("shows the empty message", async () => {
    users = [];
    serveUsers();
    renderAt("/usuarios");

    expect(
      await screen.findByText("Nenhum usuário cadastrado ainda."),
    ).toBeVisible();
  });

  it("shows each user as a card with the same labels on the phone", async () => {
    serveUsers();
    renderAt("/usuarios");

    const cards = await screen.findByRole("list", {
      name: "Usuários do portal",
    });
    const card = within(within(cards).getAllByRole("listitem")[1]);
    for (const label of [
      "Nome",
      "E-mail",
      "Papel",
      "Vendedor no ERP",
      "Situação",
    ]) {
      expect(card.getByText(label)).toBeInTheDocument();
    }
  });

  describe("registration", () => {
    it("registers a salesperson linked to an ERP salesperson and reads the list again", async () => {
      serveUsers();
      renderAt("/usuarios");
      const user = userEvent.setup({ delay: null });

      const dialog = await openRegistration(user);
      await fillRegistration(user, dialog);
      await user.selectOptions(
        await dialog.findByRole("combobox", { name: "Vendedor no ERP" }),
        "Juliana Freitas",
      );
      const readsBefore = listReads;
      await user.click(dialog.getByRole("button", { name: "Cadastrar" }));

      await waitFor(() => {
        expect(
          screen.queryByRole("dialog", { name: "Cadastrar usuário" }),
        ).not.toBeInTheDocument();
      });
      expect(sent).toEqual([
        {
          method: "POST",
          path: "/users",
          body: {
            nome: "Juliana Freitas",
            email: "juliana@distrilux.test",
            senha: "senha-inicial",
            papel: "VENDEDOR",
            codigoVendedor: "Juliana Freitas",
          },
        },
      ]);
      expect((await table()).getByText("juliana@distrilux.test")).toBeVisible();
      expect(listReads).toBeGreaterThan(readsBefore);
    });

    it("registers another administrator without an ERP salesperson", async () => {
      serveUsers();
      renderAt("/usuarios");
      const user = userEvent.setup({ delay: null });

      const dialog = await openRegistration(user);
      await fillRegistration(user, dialog, {
        nome: "Marina Costa",
        email: "marina@distrilux.test",
        papel: "Administrador",
      });

      expect(
        dialog.queryByRole("combobox", { name: "Vendedor no ERP" }),
      ).not.toBeInTheDocument();
      await user.click(dialog.getByRole("button", { name: "Cadastrar" }));

      await waitFor(() => {
        expect(sent).toHaveLength(1);
      });
      expect(sent[0].body).toEqual({
        nome: "Marina Costa",
        email: "marina@distrilux.test",
        senha: "senha-inicial",
        papel: "ADMINISTRADOR",
      });
    });

    it("offers every role", async () => {
      serveUsers();
      renderAt("/usuarios");
      const user = userEvent.setup({ delay: null });

      const dialog = await openRegistration(user);

      expect(
        within(dialog.getByRole("combobox", { name: "Papel" }))
          .getAllByRole("option")
          .map((option) => option.textContent),
      ).toEqual([
        "Vendedor",
        "Gerente comercial",
        "Financeiro",
        "Administrador",
      ]);
    });

    it("requires the ERP salesperson for a salesperson", async () => {
      serveUsers();
      renderAt("/usuarios");
      const user = userEvent.setup({ delay: null });

      const dialog = await openRegistration(user);
      await fillRegistration(user, dialog);
      await dialog.findByRole("option", { name: "Juliana Freitas" });
      await user.click(dialog.getByRole("button", { name: "Cadastrar" }));

      expect(
        await dialog.findByText("Escolha o vendedor do ERP."),
      ).toBeVisible();
      expect(sent).toEqual([]);
    });

    it("shows linked ERP names as unavailable, with who holds them", async () => {
      serveUsers();
      renderAt("/usuarios");
      const user = userEvent.setup({ delay: null });

      const dialog = await openRegistration(user);
      await user.selectOptions(
        dialog.getByRole("combobox", { name: "Papel" }),
        "Vendedor",
      );

      expect(
        await dialog.findByRole("option", { name: "Juliana Freitas" }),
      ).toBeEnabled();
      expect(
        dialog.getByRole("option", {
          name: "Patrícia Lins (ligado a Patrícia Lins, Vendedor)",
        }),
      ).toBeDisabled();
      expect(
        dialog.getByRole("option", {
          name: "Ricardo Alves (ligado a Ricardo, Gerente comercial, inativo)",
        }),
      ).toBeDisabled();
    });

    it("keeps Cadastrar unavailable while the ERP names load", async () => {
      serveUsers();
      server.use(
        http.get(`${API}/users/vendedores-erp`, async () => {
          await delay("infinite");
          return HttpResponse.json(erpSalespeople);
        }),
      );
      renderAt("/usuarios");
      const user = userEvent.setup({ delay: null });

      const dialog = await openRegistration(user);
      await user.selectOptions(
        dialog.getByRole("combobox", { name: "Papel" }),
        "Vendedor",
      );

      expect(dialog.getByRole("button", { name: "Cadastrar" })).toBeDisabled();
      await user.selectOptions(
        dialog.getByRole("combobox", { name: "Papel" }),
        "Administrador",
      );
      expect(dialog.getByRole("button", { name: "Cadastrar" })).toBeEnabled();
    });

    it("shows the field rules before sending", async () => {
      serveUsers();
      renderAt("/usuarios");
      const user = userEvent.setup({ delay: null });

      const dialog = await openRegistration(user);
      await fillRegistration(user, dialog, {
        nome: "",
        email: "juliana",
        papel: "Financeiro",
        senha: "1234567",
      });
      await user.click(dialog.getByRole("button", { name: "Cadastrar" }));

      expect(await dialog.findByText("Informe o nome.")).toBeVisible();
      expect(dialog.getByText("Informe um e-mail válido.")).toBeVisible();
      expect(
        dialog.getByText("A senha precisa ter pelo menos 8 caracteres."),
      ).toBeVisible();
      expect(sent).toEqual([]);
    });

    it("lets the ERP salespeople load again after a failure", async () => {
      let fail = true;
      serveUsers();
      server.use(
        http.get(`${API}/users/vendedores-erp`, () =>
          fail
            ? HttpResponse.json({ status: 500 }, { status: 500 })
            : HttpResponse.json(erpSalespeople),
        ),
      );
      renderAt("/usuarios");
      const user = userEvent.setup({ delay: null });

      const dialog = await openRegistration(user);
      expect(
        await dialog.findByText(
          "Não foi possível carregar os vendedores do ERP.",
        ),
      ).toBeVisible();
      fail = false;
      await user.click(dialog.getByRole("button", { name: "Tentar de novo" }));

      expect(
        await dialog.findByRole("option", { name: "Juliana Freitas" }),
      ).toBeInTheDocument();
    });

    it.each([
      [
        "EMAIL_JA_CADASTRADO",
        "Já existe um usuário com este e-mail.",
        "E-mail",
      ],
      [
        "VENDEDOR_JA_LIGADO",
        "Este vendedor do ERP já está ligado a outro usuário.",
        "Vendedor no ERP",
      ],
      [
        "VENDEDOR_DESCONHECIDO",
        "Este nome não aparece como vendedor em nenhum cliente do ERP.",
        "Vendedor no ERP",
      ],
      ["VENDEDOR_SEM_CODIGO", "Escolha o vendedor do ERP.", "Vendedor no ERP"],
    ] as const)(
      "shows the message of %s on its field and keeps the form",
      async (codigo, message, field) => {
        serveUsers({ refuse: codigo });
        renderAt("/usuarios");
        const user = userEvent.setup({ delay: null });

        const dialog = await openRegistration(user);
        await fillRegistration(user, dialog);
        await user.selectOptions(
          await dialog.findByRole("combobox", { name: "Vendedor no ERP" }),
          "Juliana Freitas",
        );
        await user.click(dialog.getByRole("button", { name: "Cadastrar" }));

        const input =
          field === "E-mail"
            ? dialog.getByRole("textbox", { name: field })
            : dialog.getByRole("combobox", { name: field });
        await waitFor(() => {
          expect(input).toHaveAccessibleDescription(message);
        });
        expect(dialog.getByRole("textbox", { name: "Nome" })).toHaveValue(
          "Juliana Freitas",
        );
      },
    );

    it("shows a general message for an unexpected failure", async () => {
      serveUsers({ refuse: 500 });
      renderAt("/usuarios");
      const user = userEvent.setup({ delay: null });

      const dialog = await openRegistration(user);
      await fillRegistration(user, dialog, { papel: "Financeiro" });
      await user.click(dialog.getByRole("button", { name: "Cadastrar" }));

      expect(
        await dialog.findByText("Não foi possível salvar. Tente de novo."),
      ).toBeVisible();
    });

    it("sends nothing while the ERP salespeople failed to load", async () => {
      serveUsers({
        salespeople: HttpResponse.json({ status: 500 }, { status: 500 }),
      });
      renderAt("/usuarios");
      const user = userEvent.setup({ delay: null });

      const dialog = await openRegistration(user);
      await fillRegistration(user, dialog);
      await dialog.findByText(
        "Não foi possível carregar os vendedores do ERP.",
      );

      expect(dialog.getByRole("button", { name: "Cadastrar" })).toBeDisabled();
      expect(sent).toEqual([]);
    });

    it("keeps Salvar unavailable when the ERP names of a salesperson fail to load", async () => {
      serveUsers({
        salespeople: HttpResponse.json({ status: 500 }, { status: 500 }),
      });
      renderAt("/usuarios");
      const user = userEvent.setup({ delay: null });

      await user.click(
        await (
          await table()
        ).findByRole("button", { name: "Editar Patrícia Lins" }),
      );
      const dialog = within(
        screen.getByRole("dialog", { name: "Editar Patrícia Lins" }),
      );
      await dialog.findByText(
        "Não foi possível carregar os vendedores do ERP.",
      );

      expect(dialog.getByRole("button", { name: "Salvar" })).toBeDisabled();
    });

    it("keeps the loaded ERP salespeople when reading them again fails", async () => {
      let fail = false;
      serveUsers();
      server.use(
        http.get(`${API}/users/vendedores-erp`, () =>
          fail
            ? HttpResponse.json({ status: 500 }, { status: 500 })
            : HttpResponse.json(erpSalespeople),
        ),
      );
      renderAt("/usuarios");
      const user = userEvent.setup({ delay: null });

      const dialog = await openRegistration(user);
      await fillRegistration(user, dialog);
      await user.selectOptions(
        await dialog.findByRole("combobox", { name: "Vendedor no ERP" }),
        "Juliana Freitas",
      );
      fail = true;
      await act(async () => {
        await queryClient.refetchQueries({
          queryKey: ["users", "erp-salespeople"],
        });
        // The query client tells the screen on its next tick.
        await new Promise((resolve) => setTimeout(resolve, 50));
      });
      expect(
        queryClient.getQueryState(["users", "erp-salespeople"])?.status,
      ).toBe("error");

      expect(
        dialog.getByRole("combobox", { name: "Vendedor no ERP" }),
      ).toHaveValue("Juliana Freitas");
      expect(
        dialog.queryByText("Não foi possível carregar os vendedores do ERP."),
      ).not.toBeInTheDocument();
    });

    it("reads the ERP salespeople again after a save", async () => {
      serveUsers();
      renderAt("/usuarios");
      const user = userEvent.setup({ delay: null });

      let dialog = await openRegistration(user);
      await fillRegistration(user, dialog);
      await user.selectOptions(
        await dialog.findByRole("combobox", { name: "Vendedor no ERP" }),
        "Juliana Freitas",
      );
      const readsBefore = salespeopleReads;
      await user.click(dialog.getByRole("button", { name: "Cadastrar" }));
      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });

      dialog = await openRegistration(user);
      await dialog.findByRole("option", { name: "Juliana Freitas" });
      expect(salespeopleReads).toBeGreaterThan(readsBefore);
    });

    it("keeps no password in the portal after a registration closes, sent or refused", async () => {
      serveUsers({ refuse: "EMAIL_JA_CADASTRADO" });
      renderAt("/usuarios");
      const user = userEvent.setup({ delay: null });

      const dialog = await openRegistration(user);
      await fillRegistration(user, dialog, { papel: "Financeiro" });
      await user.click(dialog.getByRole("button", { name: "Cadastrar" }));
      await waitFor(() => {
        expect(sent).toHaveLength(1);
      });
      expect(heldMutationVariables()).toContain("senha-inicial");
      await user.click(dialog.getByRole("button", { name: "Cancelar" }));

      await waitFor(() => {
        expect(heldMutationVariables()).not.toContain("senha-inicial");
      });
    });

    it("does not keep the password after the form closes", async () => {
      serveUsers();
      renderAt("/usuarios");
      const user = userEvent.setup({ delay: null });

      let dialog = await openRegistration(user);
      await fillRegistration(user, dialog, { papel: "Financeiro" });
      await user.click(dialog.getByRole("button", { name: "Cadastrar" }));
      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });

      dialog = await openRegistration(user);
      expect(dialog.getByLabelText("Senha inicial")).toHaveValue("");
      expect(
        screen.queryByDisplayValue("senha-inicial"),
      ).not.toBeInTheDocument();
      expect(dialog.getByLabelText("Senha inicial")).toHaveAttribute(
        "type",
        "password",
      );
    });
  });

  describe("editing", () => {
    it("changes the name and role and clears the ERP link of a non-salesperson", async () => {
      serveUsers();
      renderAt("/usuarios");
      const user = userEvent.setup({ delay: null });

      await user.click(
        await (
          await table()
        ).findByRole("button", { name: "Editar Patrícia Lins" }),
      );
      const dialog = within(
        screen.getByRole("dialog", { name: "Editar Patrícia Lins" }),
      );
      expect(
        await dialog.findByRole("option", { name: "Patrícia Lins" }),
      ).toBeEnabled();
      const name = dialog.getByRole("textbox", { name: "Nome" });
      await user.clear(name);
      await user.type(name, "Patrícia Lins Souza");
      await user.selectOptions(
        dialog.getByRole("combobox", { name: "Papel" }),
        "Gerente comercial",
      );
      expect(
        dialog.queryByRole("combobox", { name: "Vendedor no ERP" }),
      ).not.toBeInTheDocument();
      await user.click(dialog.getByRole("button", { name: "Salvar" }));

      await waitFor(() => {
        expect(sent).toHaveLength(1);
      });
      expect(sent[0]).toEqual({
        method: "PATCH",
        path: `/users/${seller.id}`,
        body: {
          nome: "Patrícia Lins Souza",
          papel: "GERENTE",
          codigoVendedor: null,
        },
      });
      expect(
        await (await table()).findByText("Patrícia Lins Souza"),
      ).toBeVisible();
    });

    it("sends only the name, keeping what another administrator changed meanwhile", async () => {
      serveUsers();
      renderAt("/usuarios");
      const user = userEvent.setup({ delay: null });

      await user.click(
        await (
          await table()
        ).findByRole("button", { name: "Editar Patrícia Lins" }),
      );
      const dialog = within(
        screen.getByRole("dialog", { name: "Editar Patrícia Lins" }),
      );
      await dialog.findByRole("option", { name: "Patrícia Lins" });
      // Another administrator makes her a manager while the form is open.
      users = users.map((each) =>
        each.id === seller.id
          ? { ...each, papel: "GERENTE", codigoVendedor: null }
          : each,
      );
      const name = dialog.getByRole("textbox", { name: "Nome" });
      await user.clear(name);
      await user.type(name, "Patrícia Lins Souza");
      await user.click(dialog.getByRole("button", { name: "Salvar" }));

      await waitFor(() => {
        expect(sent).toHaveLength(1);
      });
      expect(sent[0].body).toEqual({ nome: "Patrícia Lins Souza" });
      expect(users.find((each) => each.id === seller.id)).toMatchObject({
        nome: "Patrícia Lins Souza",
        papel: "GERENTE",
        codigoVendedor: null,
      });
    });

    it("does not send a cleared ERP link to a user who has none", async () => {
      serveUsers();
      renderAt("/usuarios");
      const user = userEvent.setup({ delay: null });

      await user.click(
        await (
          await table()
        ).findByRole("button", { name: `Editar ${inactiveManager.nome}` }),
      );
      const dialog = within(screen.getByRole("dialog"));
      await user.selectOptions(
        dialog.getByRole("combobox", { name: "Situação" }),
        "Ativo",
      );
      await user.click(dialog.getByRole("button", { name: "Salvar" }));

      await waitFor(() => {
        expect(sent).toHaveLength(1);
      });
      expect(sent[0].body).toEqual({ ativo: true });
    });

    it("closes without sending when nothing changed", async () => {
      serveUsers();
      renderAt("/usuarios");
      const user = userEvent.setup({ delay: null });

      await user.click(
        await (
          await table()
        ).findByRole("button", { name: "Editar Lucas Moura" }),
      );
      await user.click(
        within(screen.getByRole("dialog")).getByRole("button", {
          name: "Salvar",
        }),
      );

      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });
      expect(sent).toEqual([]);
    });

    it("keeps one reader of the ERP salespeople while the form is open", async () => {
      serveUsers();
      renderAt("/usuarios");
      const user = userEvent.setup({ delay: null });

      await user.click(
        await (
          await table()
        ).findByRole("button", { name: "Editar Patrícia Lins" }),
      );
      await within(screen.getByRole("dialog")).findByRole("option", {
        name: "Patrícia Lins",
      });

      expect(
        queryClient
          .getQueryCache()
          .find({ queryKey: ["users", "erp-salespeople"] })
          ?.getObserversCount(),
      ).toBe(1);
    });

    it("shows the current ERP salesperson while the list loads", async () => {
      serveUsers();
      server.use(
        http.get(`${API}/users/vendedores-erp`, async () => {
          await delay("infinite");
          return HttpResponse.json(erpSalespeople);
        }),
      );
      renderAt("/usuarios");
      const user = userEvent.setup({ delay: null });

      await user.click(
        await (
          await table()
        ).findByRole("button", { name: "Editar Patrícia Lins" }),
      );
      const dialog = within(
        screen.getByRole("dialog", { name: "Editar Patrícia Lins" }),
      );

      expect(
        dialog.getByRole("combobox", { name: "Vendedor no ERP" }),
      ).toHaveValue("Patrícia Lins");
      expect(dialog.getByRole("button", { name: "Salvar" })).toBeDisabled();
    });

    it("shows and keeps the current ERP salesperson when the ERP list omits it", async () => {
      serveUsers({
        salespeople: erpSalespeople.filter(
          (each) => each.codigoVendedor !== "Patrícia Lins",
        ),
      });
      renderAt("/usuarios");
      const user = userEvent.setup({ delay: null });

      await user.click(
        await (
          await table()
        ).findByRole("button", { name: "Editar Patrícia Lins" }),
      );
      const dialog = within(
        screen.getByRole("dialog", { name: "Editar Patrícia Lins" }),
      );
      await dialog.findByRole("option", { name: "Juliana Freitas" });

      expect(
        dialog.getByRole("combobox", { name: "Vendedor no ERP" }),
      ).toHaveValue("Patrícia Lins");
      expect(
        dialog.getByRole("option", {
          name: "Patrícia Lins (não está mais no ERP)",
        }),
      ).toBeEnabled();
    });

    it("asks before deactivating and sends only after Desativar", async () => {
      serveUsers();
      renderAt("/usuarios");
      const user = userEvent.setup({ delay: null });

      await user.click(
        await (
          await table()
        ).findByRole("button", { name: "Editar Patrícia Lins" }),
      );
      let dialog = within(screen.getByRole("dialog"));
      await user.selectOptions(
        dialog.getByRole("combobox", { name: "Situação" }),
        "Inativo",
      );
      await user.click(dialog.getByRole("button", { name: "Salvar" }));

      dialog = within(
        screen.getByRole("dialog", { name: "Desativar Patrícia Lins?" }),
      );
      expect(
        dialog.getByText("A pessoa perde o acesso ao portal."),
      ).toBeVisible();
      expect(sent).toEqual([]);
      await user.click(dialog.getByRole("button", { name: "Voltar" }));

      dialog = within(
        screen.getByRole("dialog", { name: "Editar Patrícia Lins" }),
      );
      expect(dialog.getByRole("combobox", { name: "Situação" })).toHaveValue(
        "inativo",
      );
      expect(sent).toEqual([]);
      await user.click(dialog.getByRole("button", { name: "Salvar" }));
      await user.click(
        within(screen.getByRole("dialog")).getByRole("button", {
          name: "Desativar",
        }),
      );

      await waitFor(() => {
        expect(sent).toHaveLength(1);
      });
      expect(sent[0].body).toMatchObject({ ativo: false });
      expect(
        await (await rowOf("patricia@distrilux.test")).findByText("Inativo"),
      ).toBeVisible();
    });

    it("shows the last administrator message and keeps the user active", async () => {
      serveUsers({ refuse: "ULTIMO_ADMINISTRADOR" });
      renderAt("/usuarios");
      const user = userEvent.setup({ delay: null });

      await user.click(
        await (
          await table()
        ).findByRole("button", { name: "Editar Lucas Moura" }),
      );
      const dialog = within(screen.getByRole("dialog"));
      await user.selectOptions(
        dialog.getByRole("combobox", { name: "Situação" }),
        "Inativo",
      );
      await user.click(dialog.getByRole("button", { name: "Salvar" }));
      await user.click(
        within(screen.getByRole("dialog")).getByRole("button", {
          name: "Desativar",
        }),
      );

      expect(
        await within(screen.getByRole("dialog")).findByText(
          "O portal precisa de pelo menos um administrador ativo.",
        ),
      ).toBeVisible();
      await user.click(
        within(screen.getByRole("dialog")).getByRole("button", {
          name: "Cancelar",
        }),
      );
      expect(
        (await rowOf("lucas@distrilux.test")).getByText("Ativo"),
      ).toBeVisible();
    });
  });

  describe("own account", () => {
    const otherAdministrator = user({
      id: "5e6f7a8b-9c0d-4e1f-8a2b-3c4d5e6f7a8b",
      nome: "Marina Rocha",
      email: "marina@distrilux.test",
      papel: "ADMINISTRADOR",
      codigoVendedor: null,
    });

    // The session follows the saved account, as the server's authenticate
    // reads it on every request: an inactive account is signed out.
    function serveSessionFromUsers() {
      server.use(
        http.get(`${API}/auth/me`, () => {
          const me = users.find((each) => each.id === ADMIN_ID);
          if (me === undefined || !me.ativo) {
            return HttpResponse.json(
              { title: "Unauthorized", status: 401 },
              { status: 401 },
            );
          }
          return HttpResponse.json({
            id: me.id,
            nome: me.nome,
            papel: me.papel,
          });
        }),
      );
    }

    async function editSelf(user: ReturnType<typeof userEvent.setup>) {
      await user.click(
        await (
          await table()
        ).findByRole("button", { name: "Editar Lucas Moura" }),
      );
      return within(screen.getByRole("dialog", { name: "Editar Lucas Moura" }));
    }

    beforeEach(() => {
      users = [administrator, otherAdministrator, seller];
    });

    it("follows a change of their own role at once", async () => {
      serveUsers();
      const router = renderAt("/usuarios");
      serveSessionFromUsers();
      const user = userEvent.setup({ delay: null });

      const dialog = await editSelf(user);
      await user.selectOptions(
        dialog.getByRole("combobox", { name: "Papel" }),
        "Financeiro",
      );
      await user.click(dialog.getByRole("button", { name: "Salvar" }));

      expect(
        await screen.findByRole("heading", { level: 1, name: "Clientes" }),
      ).toBeVisible();
      expect(address(router)).toBe("/clientes");
      const menu = screen.getByRole("navigation", { name: "Menu" });
      expect(
        within(menu).queryByRole("link", { name: "Usuários" }),
      ).not.toBeInTheDocument();
    });

    it("forgets the users and does not read them again after a change of their own role", async () => {
      serveUsers();
      renderAt("/usuarios");
      serveSessionFromUsers();
      const user = userEvent.setup({ delay: null });

      const dialog = await editSelf(user);
      await user.selectOptions(
        dialog.getByRole("combobox", { name: "Papel" }),
        "Financeiro",
      );
      const readsBeforeSave = listReads;
      await user.click(dialog.getByRole("button", { name: "Salvar" }));

      expect(
        await screen.findByRole("heading", { level: 1, name: "Clientes" }),
      ).toBeVisible();
      expect(listReads).toBe(readsBeforeSave);
      // No e-mail or role of anyone stays in the cache.
      expect(
        queryClient
          .getQueryCache()
          .findAll({ queryKey: ["users"] })
          .map((query) => query.state.data)
          .filter((data) => data !== undefined),
      ).toEqual([]);
    });

    it("stays and offers Tentar de novo when the sign-out fails after deactivating their own account", async () => {
      serveUsers();
      const router = renderAt("/usuarios");
      serveSessionFromUsers();
      let signOutFails = true;
      server.use(
        http.post(`${API}/auth/logout`, () =>
          signOutFails
            ? HttpResponse.json(
                { title: "Internal Server Error", status: 500 },
                { status: 500 },
              )
            : new HttpResponse(null, { status: 204 }),
        ),
      );
      const user = userEvent.setup({ delay: null });

      let dialog = await editSelf(user);
      await user.selectOptions(
        dialog.getByRole("combobox", { name: "Situação" }),
        "Inativo",
      );
      await user.click(dialog.getByRole("button", { name: "Salvar" }));
      dialog = within(
        screen.getByRole("dialog", { name: "Desativar Lucas Moura?" }),
      );
      await user.click(dialog.getByRole("button", { name: "Desativar" }));

      expect(
        await screen.findByText(
          "Sua conta foi desativada, mas não foi possível sair do portal. Tente de novo.",
        ),
      ).toBeVisible();
      expect(router.state.location.pathname).toBe("/usuarios");

      signOutFails = false;
      await user.click(screen.getByRole("button", { name: "Tentar de novo" }));

      expect(
        await screen.findByRole("heading", {
          level: 1,
          name: "Entrar no portal",
        }),
      ).toBeVisible();
      expect(router.state.location.pathname).toBe("/entrar");
    });

    it("signs out after deactivating their own account", async () => {
      serveUsers();
      const router = renderAt("/usuarios");
      serveSessionFromUsers();
      let signedOut = 0;
      server.use(
        http.post(`${API}/auth/logout`, () => {
          signedOut += 1;
          return new HttpResponse(null, { status: 204 });
        }),
      );
      const user = userEvent.setup({ delay: null });

      let dialog = await editSelf(user);
      await user.selectOptions(
        dialog.getByRole("combobox", { name: "Situação" }),
        "Inativo",
      );
      await user.click(dialog.getByRole("button", { name: "Salvar" }));
      dialog = within(
        screen.getByRole("dialog", { name: "Desativar Lucas Moura?" }),
      );
      await user.click(dialog.getByRole("button", { name: "Desativar" }));

      expect(
        await screen.findByRole("heading", {
          level: 1,
          name: "Entrar no portal",
        }),
      ).toBeVisible();
      expect(router.state.location.pathname).toBe("/entrar");
      expect(signedOut).toBe(1);
    });

    it("stays on Usuários after saving another user's account", async () => {
      serveUsers();
      const router = renderAt("/usuarios");
      serveSessionFromUsers();
      const user = userEvent.setup({ delay: null });

      await user.click(
        await (
          await table()
        ).findByRole("button", { name: "Editar Marina Rocha" }),
      );
      const dialog = within(
        screen.getByRole("dialog", { name: "Editar Marina Rocha" }),
      );
      await user.selectOptions(
        dialog.getByRole("combobox", { name: "Papel" }),
        "Financeiro",
      );
      await user.click(dialog.getByRole("button", { name: "Salvar" }));

      await waitFor(() => {
        expect(
          screen.queryByRole("dialog", { name: "Editar Marina Rocha" }),
        ).not.toBeInTheDocument();
      });
      expect(address(router)).toBe("/usuarios");
      expect(
        within(screen.getByRole("navigation", { name: "Menu" })).getByRole(
          "link",
          { name: "Usuários" },
        ),
      ).toBeVisible();
    });
  });

  describe("password reset", () => {
    it("sets a new password, closes, and opens empty again", async () => {
      serveUsers();
      renderAt("/usuarios");
      const user = userEvent.setup({ delay: null });

      await user.click(
        await (
          await table()
        ).findByRole("button", { name: "Redefinir senha de Patrícia Lins" }),
      );
      let dialog = within(
        screen.getByRole("dialog", {
          name: "Redefinir senha de Patrícia Lins",
        }),
      );
      expect(
        dialog.getByText("A pessoa passa a entrar só com a nova senha."),
      ).toBeVisible();
      await user.type(dialog.getByLabelText("Nova senha"), "1234567");
      await user.click(dialog.getByRole("button", { name: "Redefinir senha" }));
      expect(
        await dialog.findByText("A senha precisa ter pelo menos 8 caracteres."),
      ).toBeVisible();
      expect(sent).toEqual([]);

      await user.type(dialog.getByLabelText("Nova senha"), "8");
      await user.click(dialog.getByRole("button", { name: "Redefinir senha" }));

      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });
      expect(sent).toEqual([
        {
          method: "POST",
          path: `/users/${seller.id}/redefinir-senha`,
          body: { senha: "12345678" },
        },
      ]);
      await user.click(
        (await table()).getByRole("button", {
          name: "Redefinir senha de Patrícia Lins",
        }),
      );
      dialog = within(screen.getByRole("dialog"));
      expect(dialog.getByLabelText("Nova senha")).toHaveValue("");
      await waitFor(() => {
        expect(heldMutationVariables()).not.toContain("12345678");
      });
    });

    it("shows its own message when the reset fails", async () => {
      serveUsers({ refuse: 500 });
      renderAt("/usuarios");
      const user = userEvent.setup({ delay: null });

      await user.click(
        await (
          await table()
        ).findByRole("button", { name: "Redefinir senha de Patrícia Lins" }),
      );
      const dialog = within(screen.getByRole("dialog"));
      await user.type(dialog.getByLabelText("Nova senha"), "12345678");
      await user.click(dialog.getByRole("button", { name: "Redefinir senha" }));

      expect(
        await dialog.findByText(
          "Não foi possível redefinir a senha. Tente de novo.",
        ),
      ).toBeVisible();
    });
  });
});
