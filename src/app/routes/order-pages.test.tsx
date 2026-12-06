import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { beforeEach, describe, expect, it } from "vitest";

import { createAuthApiClient } from "@/features/auth/api/auth-api-client";
import { AuthApiClientProvider } from "@/features/auth/components/auth-api-client-provider";
import { customerProfile } from "@/features/customers/__tests__/customer-test-data";
import {
  CLIENTE_ID,
  ORDER_ID,
  cabo,
  line,
  order,
} from "@/features/orders/__tests__/order-test-data";
import { env } from "@/shared/lib/env/env";
import { server } from "@/shared/testing/msw/server";

import { routes } from "../router";

const SESSIONS = {
  VENDEDOR: {
    id: "3f1c2a4e-8b7d-4c6a-9e2f-1a2b3c4d5e6f",
    nome: "Patrícia Lins",
    papel: "VENDEDOR",
  },
  GERENTE: {
    id: "7a2b4c6d-1e3f-4a5b-8c7d-9e0f1a2b3c4d",
    nome: "Fernanda Cavalcanti",
    papel: "GERENTE",
  },
  FINANCEIRO: {
    id: "b1c2d3e4-f5a6-4b7c-8d9e-0f1a2b3c4d5e",
    nome: "Sérgio Barros",
    papel: "FINANCEIRO",
  },
  ADMINISTRADOR: {
    id: "c4d5e6f7-a8b9-4c0d-9e1f-2a3b4c5d6e7f",
    nome: "Lucas Moura",
    papel: "ADMINISTRADOR",
  },
} as const;

const API = env.VITE_API_URL;
const EDIT_PATH = `/pedidos/${ORDER_ID}/editar`;
const TITLE = "Novo pedido · Construtora Exemplo Ltda";
let posts: unknown[] = [];

beforeEach(() => {
  posts = [];
  server.use(
    http.post(`${API}/pedidos`, async ({ request }) => {
      posts.push(await request.json());
      return HttpResponse.json(order(), { status: 201 });
    }),
    http.get(`${API}/pedidos/${ORDER_ID}`, () => HttpResponse.json(order())),
  );
});

// A path, or a path with the navigation state the screen that led there sent.
function renderAt(
  path: string | { pathname: string; state: unknown },
  role: keyof typeof SESSIONS,
) {
  server.use(
    http.get(`${API}/auth/me`, () => HttpResponse.json(SESSIONS[role])),
  );
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  render(
    <QueryClientProvider client={queryClient}>
      <AuthApiClientProvider client={createAuthApiClient()}>
        <RouterProvider router={router} />
      </AuthApiClientProvider>
    </QueryClientProvider>,
  );

  return { router };
}

describe("new order page", () => {
  it.each(["VENDEDOR", "GERENTE"] as const)(
    "opens the draft for %s and replaces the address with the order screen",
    async (role) => {
      const { router } = renderAt(`/pedidos/novo?cliente=${CLIENTE_ID}`, role);

      expect(
        await screen.findByRole(
          "heading",
          { level: 1, name: TITLE },
          { timeout: 3_000 },
        ),
      ).toBeInTheDocument();
      expect(router.state.location.pathname).toBe(EDIT_PATH);
      expect(router.state.historyAction).toBe("REPLACE");
      expect(posts).toEqual([{ clienteId: CLIENTE_ID }]);
    },
  );

  it("reads the order on reload without opening another draft", async () => {
    renderAt(EDIT_PATH, "VENDEDOR");

    expect(
      await screen.findByRole("heading", { level: 1, name: TITLE }),
    ).toBeInTheDocument();
    expect(posts).toEqual([]);
  });
});

describe("access to the order screens", () => {
  it.each(["FINANCEIRO", "ADMINISTRADOR"] as const)(
    "denies the order screen to %s",
    async (role) => {
      renderAt(EDIT_PATH, role);

      expect(
        await screen.findByText("Você não tem acesso a esta página"),
      ).toBeInTheDocument();
    },
  );

  it("denies the new order route to finance", async () => {
    renderAt(`/pedidos/novo?cliente=${CLIENTE_ID}`, "FINANCEIRO");

    expect(
      await screen.findByText("Você não tem acesso a esta página"),
    ).toBeInTheDocument();
    expect(posts).toEqual([]);
  });
});

describe("leaving the order screen", () => {
  it("takes the salesperson to Meus pedidos", async () => {
    const { router } = renderAt(EDIT_PATH, "VENDEDOR");

    await userEvent
      .setup()
      .click(
        await screen.findByRole("button", { name: "Salvar rascunho e sair" }),
      );

    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/pedidos");
    });
  });

  it("takes the sales manager to the orders list after saving", async () => {
    const { router } = renderAt(EDIT_PATH, "GERENTE");

    await userEvent
      .setup()
      .click(
        await screen.findByRole("button", { name: "Salvar rascunho e sair" }),
      );

    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/pedidos");
    });
  });
});

describe("order page", () => {
  const ORDER_PATH = `/pedidos/${ORDER_ID}`;

  it.each(["VENDEDOR", "GERENTE"] as const)(
    "opens the order page for %s",
    async (role) => {
      renderAt(ORDER_PATH, role);

      expect(
        await screen.findByRole("heading", { level: 1, name: "Pedido #12" }),
      ).toBeInTheDocument();
    },
  );

  it("denies the order page to the administrator", async () => {
    renderAt(ORDER_PATH, "ADMINISTRADOR");

    expect(
      await screen.findByText("Você não tem acesso a esta página"),
    ).toBeInTheDocument();
  });

  it.each(["RASCUNHO", "BLOQUEADO_POR_CREDITO", "ERRO_DE_ENVIO"] as const)(
    "lets finance read a %s order without editing or retrying submission",
    async (status) => {
      server.use(
        http.get(`${API}/pedidos/${ORDER_ID}`, () =>
          HttpResponse.json(order({ status })),
        ),
      );
      renderAt(ORDER_PATH, "FINANCEIRO");

      expect(
        await screen.findByRole("heading", { level: 1, name: "Pedido #12" }),
      ).toBeInTheDocument();
      expect(screen.getByRole("link", { name: /Voltar/ })).toHaveAttribute(
        "href",
        `/clientes/${CLIENTE_ID}`,
      );
      expect(
        screen.queryByRole("link", { name: "Continuar montando" }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Tentar de novo" }),
      ).not.toBeInTheDocument();
    },
  );

  it("explains a submission error to finance without suggesting a resend", async () => {
    server.use(
      http.get(`${API}/pedidos/${ORDER_ID}`, () =>
        HttpResponse.json(order({ status: "ERRO_DE_ENVIO" })),
      ),
    );
    renderAt(ORDER_PATH, "FINANCEIRO");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /^Erro de envio\. O ERP não confirmou o pedido\.$/,
    );
  });

  it("lands on the order page with the ERP number after sending", async () => {
    const draft = order({ itens: [line(cabo, 2)] });
    const sent = { ...draft, status: "ENVIADO_AO_ERP", numeroErp: "P-1001" };
    let reads = 0;
    server.use(
      http.get(`${API}/pedidos/${ORDER_ID}`, () => {
        reads += 1;
        return HttpResponse.json(reads === 1 ? draft : sent);
      }),
      http.post(`${API}/pedidos/${ORDER_ID}/enviar`, () =>
        HttpResponse.json(sent),
      ),
    );
    const { router } = renderAt(EDIT_PATH, "VENDEDOR");

    await userEvent
      .setup()
      .click(await screen.findByRole("button", { name: "Enviar ao ERP" }));

    expect(
      await screen.findByText("Pedido enviado ao ERP: nº P-1001"),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(ORDER_PATH);
    expect(
      await screen.findByRole("heading", { level: 1, name: "Pedido #12" }),
    ).toBeInTheDocument();
    // The notice is shown once: the address no longer carries it, so a
    // reload or the browser history does not show it again.
    await waitFor(() => {
      expect(router.state.location.state).toBeNull();
    });
    expect(
      screen.getByText("Pedido enviado ao ERP: nº P-1001"),
    ).toBeInTheDocument();
  });
  it("does not bring the notice of one order to another order's page", async () => {
    const OTHER_ID = "9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d";
    const draft = order({ itens: [line(cabo, 2)] });
    const sent = { ...draft, status: "ENVIADO_AO_ERP", numeroErp: "P-1001" };
    let reads = 0;
    server.use(
      http.get(`${API}/pedidos/${ORDER_ID}`, () => {
        reads += 1;
        return HttpResponse.json(reads === 1 ? draft : sent);
      }),
      http.post(`${API}/pedidos/${ORDER_ID}/enviar`, () =>
        HttpResponse.json(sent),
      ),
      http.get(`${API}/pedidos/${OTHER_ID}`, () =>
        HttpResponse.json(order({ id: OTHER_ID, numero: 13 })),
      ),
    );
    const { router } = renderAt(EDIT_PATH, "VENDEDOR");
    await userEvent
      .setup()
      .click(await screen.findByRole("button", { name: "Enviar ao ERP" }));
    expect(
      await screen.findByText("Pedido enviado ao ERP: nº P-1001"),
    ).toBeInTheDocument();

    await router.navigate(`/pedidos/${OTHER_ID}`);

    expect(
      await screen.findByRole("heading", { level: 1, name: "Pedido #13" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Pedido enviado ao ERP: nº P-1001"),
    ).not.toBeInTheDocument();
  });
});

// FRONT-06: "← Voltar" goes back to the list the person came from, even after
// the page drops a notice from the address.
describe("way back from the order page", () => {
  const ORDER_PATH = `/pedidos/${ORDER_ID}`;
  const FILTERED_LIST = "/pedidos?status=ENVIADO_AO_ERP&pagina=2";

  it("goes back to the list with its filters and page", async () => {
    renderAt(
      { pathname: ORDER_PATH, state: { from: FILTERED_LIST } },
      "VENDEDOR",
    );

    expect(await screen.findByRole("link", { name: "Voltar" })).toHaveAttribute(
      "href",
      FILTERED_LIST,
    );
  });

  it("goes back to the client's profile when the order was opened directly", async () => {
    renderAt(ORDER_PATH, "VENDEDOR");

    expect(await screen.findByRole("link", { name: "Voltar" })).toHaveAttribute(
      "href",
      `/clientes/${CLIENTE_ID}`,
    );
  });

  it.each([
    "https://evil.example/pedidos",
    "//evil.example/pedidos",
    "/usuarios",
    "/pedidosx",
  ])(
    "goes back to the client's profile when the way back is %s, outside the order list",
    async (from) => {
      renderAt({ pathname: ORDER_PATH, state: { from } }, "VENDEDOR");

      expect(
        await screen.findByRole("link", { name: "Voltar" }),
      ).toHaveAttribute("href", `/clientes/${CLIENTE_ID}`);
    },
  );

  it.each(["GERENTE", "FINANCEIRO"] as const)(
    "returns %s to the client profile when the order was opened directly",
    async (role) => {
      const profile = customerProfile();
      server.use(
        http.get(`${API}/clientes/${CLIENTE_ID}`, () =>
          HttpResponse.json(profile),
        ),
      );
      const { router } = renderAt(ORDER_PATH, role);

      await userEvent
        .setup()
        .click(await screen.findByRole("link", { name: "Voltar" }));

      expect(
        await screen.findByRole("heading", {
          level: 1,
          name: profile.razaoSocial,
        }),
      ).toBeInTheDocument();
      expect(router.state.location.pathname).toBe(`/clientes/${CLIENTE_ID}`);
    },
  );

  it("keeps the way back when it drops the notice from the address", async () => {
    const { router } = renderAt(
      {
        pathname: ORDER_PATH,
        state: {
          from: FILTERED_LIST,
          notice: "Pedido enviado ao ERP: nº P-1001",
        },
      },
      "VENDEDOR",
    );

    expect(
      await screen.findByText("Pedido enviado ao ERP: nº P-1001"),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(router.state.location.state).toEqual({ from: FILTERED_LIST });
    });
    expect(screen.getByRole("link", { name: "Voltar" })).toHaveAttribute(
      "href",
      FILTERED_LIST,
    );
  });
});
