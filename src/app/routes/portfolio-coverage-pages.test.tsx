import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { createAuthApiClient } from "@/features/auth/api/auth-api-client";
import { AuthApiClientProvider } from "@/features/auth/components/auth-api-client-provider";
import {
  customerPage,
  customerProfile,
  exemplo,
} from "@/features/customers/__tests__/customer-test-data";
import {
  cabo,
  line,
  order,
  ORDER_ID,
} from "@/features/orders/__tests__/order-test-data";
import { env } from "@/shared/lib/env/env";
import { server } from "@/shared/testing/msw/server";

import { routes } from "../router";

const API = env.VITE_API_URL;
const NOTICE = "Você está cobrindo a carteira de Patrícia até 11/12/2026.";
const LABEL = "Carteira de Patrícia";

const coverage = {
  id: "9d8c7b6a-5f4e-4d3c-8b2a-1f0e9d8c7b6a",
  vendedorNome: "Patrícia",
  codigoVendedor: "Patrícia Lins",
  fim: "2026-12-11",
};
const juliana = {
  id: "1b2c3d4e-5f6a-4b7c-8d9e-0f1a2b3c4d5e",
  nome: "Juliana",
  papel: "VENDEDOR",
};

const covered = { ...exemplo, codigoVendedor: "Patrícia Lins" };
const own = {
  ...exemplo,
  id: "2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d",
  codigoErp: "C0100",
  razaoSocial: "Elétrica Própria Ltda",
  codigoVendedor: "Juliana Freitas",
};

const draft = order({ itens: [line(cabo, 2)] });
const listItem = {
  id: ORDER_ID,
  numero: 12,
  cliente: draft.cliente,
  vendedor: draft.vendedor,
  criadoEm: draft.criadoEm,
  status: draft.status,
  numeroErp: null,
  totalCentavos: draft.totalCentavos,
  criadoPor: draft.criadoPor,
};
const risk = (cliente: typeof exemplo, riscoId: string) => ({
  riscoId,
  cliente: {
    id: cliente.id,
    codigoErp: cliente.codigoErp,
    razaoSocial: cliente.razaoSocial,
    segmento: "Construtora",
  },
  codigoVendedor: cliente.codigoVendedor,
  vendedorNome: null,
  faixa: "ALTO",
  motivoPrincipal: "Sem compras há 90 dias",
  calculadoEm: "2026-12-07T09:00:00.000Z",
  ultimaCompraEm: null,
  faturamento12MesesCentavos: 100_000,
  contato: null,
  prazoContato: null,
  contatoAtrasado: false,
});

function serve(coverages: unknown[]) {
  server.use(
    http.get(`${API}/auth/me`, () =>
      HttpResponse.json({ ...juliana, substituicoesEmVigor: coverages }),
    ),
    http.get(`${API}/clientes`, () =>
      HttpResponse.json(customerPage([covered, own])),
    ),
    http.get(`${API}/clientes/:id`, () =>
      HttpResponse.json(customerProfile({ codigoVendedor: "Patrícia Lins" })),
    ),
    http.get(`${API}/clientes-em-risco`, () =>
      HttpResponse.json({
        calculadoEm: "2026-12-07T09:00:00.000Z",
        segmentos: [],
        vendedores: [],
        itens: [
          risk(covered, "4d5e6f7a-8b9c-4d0e-9f1a-2b3c4d5e6f7a"),
          risk(own, "5e6f7a8b-9c0d-4e1f-8a2b-3c4d5e6f7a8b"),
        ],
      }),
    ),
    http.get(`${API}/pedidos`, () =>
      HttpResponse.json({
        itens: [listItem],
        total: 1,
        pagina: 1,
        tamanhoPagina: 25,
      }),
    ),
    http.get(`${API}/pedidos/:id`, () => HttpResponse.json(draft)),
  );
}

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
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
}

async function rowOf(table: string, text: string) {
  const found = await screen.findByRole("table", { name: table });
  return within(found).getByRole("row", { name: new RegExp(text) });
}

describe("covered portfolio", () => {
  it("shows the notice and marks only the covered client", async () => {
    serve([coverage]);
    renderAt("/clientes");

    expect(await screen.findByText(NOTICE)).toBeInTheDocument();
    expect(await rowOf("Clientes", covered.razaoSocial)).toHaveTextContent(
      LABEL,
    );
    expect(await rowOf("Clientes", own.razaoSocial)).not.toHaveTextContent(
      LABEL,
    );
    expect(
      screen.getByText(/Mostrando a sua carteira e as que você está cobrindo/),
    ).toHaveTextContent("(2 clientes)");
  });

  it("shows nothing to who covers nobody", async () => {
    serve([]);
    renderAt("/clientes");

    expect(
      await screen.findByRole("table", { name: "Clientes" }),
    ).toBeInTheDocument();
    expect(screen.queryByText(NOTICE)).not.toBeInTheDocument();
    expect(screen.queryByText(LABEL)).not.toBeInTheDocument();
    expect(screen.getByText(/Mostrando só a sua carteira/)).toBeInTheDocument();
  });

  it("marks the covered client in the risk block of the client list", async () => {
    serve([coverage]);
    renderAt("/clientes");

    const block = await screen.findByRole("list", {
      name: "Clientes da sua carteira em risco alto",
    });
    const [first, second] = within(block).getAllByRole("listitem");

    expect(first).toHaveTextContent(LABEL);
    expect(second).not.toHaveTextContent(LABEL);
  });

  it("marks the covered client in the clients at risk", async () => {
    serve([coverage]);
    renderAt("/clientes-em-risco");

    const table = await screen.findByRole("table");
    const rows = within(table).getAllByRole("row").slice(1);

    expect(rows[0]).toHaveTextContent(LABEL);
    expect(rows[1]).not.toHaveTextContent(LABEL);
  });

  it("marks the covered client profile", async () => {
    serve([coverage]);
    renderAt(`/clientes/${covered.id}`);

    expect(await screen.findByText(LABEL)).toBeInTheDocument();
  });

  it("marks the covered order in the list", async () => {
    serve([coverage]);
    renderAt("/pedidos");

    expect(await rowOf("Pedidos", "#12")).toHaveTextContent(LABEL);
  });

  it.each([`/pedidos/${ORDER_ID}`, `/pedidos/${ORDER_ID}/editar`])(
    "marks the covered order at %s",
    async (path) => {
      serve([coverage]);
      renderAt(path);

      expect(await screen.findByText(LABEL)).toBeInTheDocument();
    },
  );

  it("shows the notice right after signing in", async () => {
    let signedIn = false;
    serve([coverage]);
    server.use(
      http.get(`${API}/auth/me`, () =>
        signedIn
          ? HttpResponse.json({
              ...juliana,
              substituicoesEmVigor: [coverage],
            })
          : HttpResponse.json({ message: "No session." }, { status: 401 }),
      ),
      http.post(`${API}/auth/login`, () => {
        signedIn = true;
        return HttpResponse.json(juliana);
      }),
    );
    const person = userEvent.setup();
    renderAt("/entrar");

    await person.type(
      await screen.findByLabelText("E-mail"),
      "juliana@distrilux.test",
    );
    await person.type(screen.getByLabelText("Senha"), "secret");
    await person.click(screen.getByRole("button", { name: "Entrar" }));

    expect(await screen.findByText(NOTICE)).toBeInTheDocument();
  });
});
