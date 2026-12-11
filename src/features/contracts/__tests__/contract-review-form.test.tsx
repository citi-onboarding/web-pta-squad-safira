import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { delay, http, HttpResponse } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { server } from "@/shared/testing/msw/server";

import { ContractReviewForm } from "../components/contract-review-form";
import type { ContractReviewValues } from "../lib/contract-form";
import { CLIENT_C9001, clientPage, contractDetail } from "./contract-test-data";

const API_URL = "http://api.test";

// Every POST /contratos the fake server received.
let sent: unknown[] = [];

const EXAMPLE: ContractReviewValues = {
  numero: "CT-EX-01",
  cliente: CLIENT_C9001,
  inicio: "2026-01-15",
  fim: "2027-01-14",
  avisoPrevioDias: 30,
  renovacaoAutomatica: false,
  temAditivo: false,
  arquivo: "CT-EX-01.pdf",
  documentoId: "40000000-0000-4000-8000-000000000001",
};

function serveContracts(
  answer: () => Response = () =>
    HttpResponse.json(contractDetail(), { status: 201 }),
) {
  server.use(
    http.get(`${API_URL}/clientes`, () => HttpResponse.json(clientPage())),
    http.post(`${API_URL}/contratos`, async ({ request }) => {
      sent.push(await request.json());
      return answer();
    }),
  );
}

beforeEach(() => {
  sent = [];
});

function renderForm(
  initialValues: ContractReviewValues = EXAMPLE,
  onDiscard?: () => void,
  onSaved?: () => void,
) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const router = createMemoryRouter(
    [
      {
        path: "/conferir",
        element: (
          <ContractReviewForm
            client={createApiClient({ baseUrl: API_URL })}
            initialValues={initialValues}
            onDiscard={onDiscard}
            onSaved={onSaved}
          />
        ),
      },
      { path: "/contratos", element: <p>Lista de contratos</p> },
    ],
    { initialEntries: ["/conferir"] },
  );
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return { router, queryClient };
}

const field = (name: string) => screen.getByRole("textbox", { name });
const select = (name: string) => screen.getByRole("combobox", { name });
const save = () =>
  screen.getByRole("button", { name: "Confirmar e salvar contrato" });

describe("contract review form", () => {
  it("shows the initial values, with the dates as dd/mm/aaaa", () => {
    serveContracts();
    renderForm({
      ...EXAMPLE,
      renovacaoAutomatica: true,
      prazoPagamentoDias: 28,
      volumeMinimoCentavos: 1_250_000,
    });

    expect(field("Número do contrato")).toHaveValue("CT-EX-01");
    expect(
      screen.getByText("Comercial Jaçanã Ltda · C9001"),
    ).toBeInTheDocument();
    expect(field("Início da vigência")).toHaveValue("15/01/2026");
    expect(field("Fim da vigência")).toHaveValue("14/01/2027");
    expect(field("Aviso prévio (dias)")).toHaveValue("30");
    expect(field("Avisar com antecedência de (dias)")).toHaveValue("30");
    expect(select("Renovação automática")).toHaveDisplayValue("Sim");
    expect(field("Prazo de pagamento (dias)")).toHaveValue("28");
    expect(field("Volume mínimo mensal (R$)")).toHaveValue("12.500,00");
    expect(select("Tem aditivo")).toHaveDisplayValue("Não");
  });

  it("shows the contract excerpt under the fields that bring one", () => {
    serveContracts();
    renderForm({
      ...EXAMPLE,
      trechos: { inicio: "vigência de 12 meses a contar de 15/01/2026" },
    });

    expect(field("Início da vigência")).toHaveAccessibleDescription(
      "Do contrato: vigência de 12 meses a contar de 15/01/2026",
    );
    expect(screen.getAllByText(/^Do contrato:/)).toHaveLength(1);
  });

  it("searches the client by code and shows the chosen one", async () => {
    serveContracts();
    renderForm({ ...EXAMPLE, cliente: null });
    const user = userEvent.setup({ delay: null });

    await user.type(
      screen.getByRole("searchbox", { name: "Cliente" }),
      "C9002",
    );
    await user.click(
      await screen.findByRole("button", {
        name: "Construtora Escarpa S.A. · C9002",
      }),
    );

    expect(
      screen.getByText("Construtora Escarpa S.A. · C9002"),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", {
        name: "Construtora Escarpa S.A. · C9002",
      }),
    ).not.toBeInTheDocument();
  });

  it("searches the client by CNPJ with punctuation", async () => {
    serveContracts();
    renderForm({ ...EXAMPLE, cliente: null });
    const user = userEvent.setup({ delay: null });

    await user.type(
      screen.getByRole("searchbox", { name: "Cliente" }),
      "11.222.333/0001-81",
    );

    expect(
      await screen.findByRole("button", {
        name: "Comercial Jaçanã Ltda · C9001",
      }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", {
        name: "Construtora Escarpa S.A. · C9002",
      }),
    ).not.toBeInTheDocument();
  });

  describe("client search states", () => {
    function manyClients(count: number) {
      return Array.from({ length: count }, (_, index) => {
        const number = String(index + 1).padStart(2, "0");
        return {
          ...clientPage().itens[0],
          id: `20000000-0000-4000-8000-0000000001${number}`,
          codigoErp: `C91${number}`,
          razaoSocial: `Comercial Serrano ${number} Ltda`,
          cnpj: `112223330001${number}`,
        };
      });
    }

    it("shows at most 8 matches and asks for a narrower term", async () => {
      serveContracts();
      server.use(
        http.get(`${API_URL}/clientes`, () =>
          HttpResponse.json({
            ...clientPage(),
            itens: manyClients(10),
            total: 10,
          }),
        ),
      );
      renderForm({ ...EXAMPLE, cliente: null });
      const user = userEvent.setup({ delay: null });

      await user.type(
        screen.getByRole("searchbox", { name: "Cliente" }),
        "Serrano",
      );

      expect(
        await screen.findByText(
          "Mostrando 8 de 10 clientes. Refine a busca para ver mais.",
        ),
      ).toBeVisible();
      expect(
        within(
          screen.getByRole("list", { name: "Clientes encontrados" }),
        ).getAllByRole("button"),
      ).toHaveLength(8);
    });

    it("says when no client matches", async () => {
      serveContracts();
      renderForm({ ...EXAMPLE, cliente: null });
      const user = userEvent.setup({ delay: null });

      await user.type(
        screen.getByRole("searchbox", { name: "Cliente" }),
        "C7777",
      );

      expect(
        await screen.findByText("Nenhum cliente encontrado."),
      ).toBeVisible();
    });

    it("says the clients are loading, then offers to try again after a failure", async () => {
      let fail = true;
      serveContracts();
      server.use(
        http.get(`${API_URL}/clientes`, async () => {
          await delay(50);
          return fail
            ? HttpResponse.json(
                { title: "Internal Server Error", status: 500, detail: "x" },
                { status: 500 },
              )
            : HttpResponse.json(clientPage());
        }),
      );
      renderForm({ ...EXAMPLE, cliente: null });
      const user = userEvent.setup({ delay: null });

      await user.type(
        screen.getByRole("searchbox", { name: "Cliente" }),
        "C9002",
      );
      expect(screen.getByText("Carregando clientes…")).toBeInTheDocument();
      expect(
        await screen.findByText("Não foi possível carregar os clientes."),
      ).toBeVisible();
      fail = false;
      await user.click(screen.getByRole("button", { name: "Tentar de novo" }));

      expect(
        await screen.findByRole("button", {
          name: "Construtora Escarpa S.A. · C9002",
        }),
      ).toBeVisible();
    });
  });

  describe("client search after the first read", () => {
    it("keeps searching the clients already read when a new read fails", async () => {
      let fail = false;
      serveContracts();
      server.use(
        http.get(`${API_URL}/clientes`, () =>
          fail
            ? HttpResponse.json(
                { title: "Internal Server Error", status: 500, detail: "x" },
                { status: 500 },
              )
            : HttpResponse.json(clientPage()),
        ),
      );
      const { queryClient } = renderForm({ ...EXAMPLE, cliente: null });
      const user = userEvent.setup({ delay: null });
      await user.type(
        screen.getByRole("searchbox", { name: "Cliente" }),
        "C9002",
      );
      await screen.findByRole("button", {
        name: "Construtora Escarpa S.A. · C9002",
      });

      fail = true;
      await queryClient.refetchQueries({ queryKey: ["customers"] });
      expect(
        queryClient.getQueryState(["customers", "portfolio"])?.status,
      ).toBe("error");
      // The screen hears about the failure after the query does.
      await delay(20);

      expect(
        screen.getByRole("button", {
          name: "Construtora Escarpa S.A. · C9002",
        }),
      ).toBeVisible();
      expect(
        screen.queryByText("Não foi possível carregar os clientes."),
      ).not.toBeInTheDocument();
    });

    it("says when the portfolio is too large to search, without trying again", async () => {
      serveContracts();
      server.use(
        http.get(`${API_URL}/clientes`, () =>
          HttpResponse.json({ ...clientPage(), total: 1_000_000 }),
        ),
      );
      renderForm({ ...EXAMPLE, cliente: null });
      const user = userEvent.setup({ delay: null });

      await user.type(
        screen.getByRole("searchbox", { name: "Cliente" }),
        "C9002",
      );

      expect(
        await screen.findByText(
          "A carteira tem mais clientes do que o portal consegue buscar. Avise a equipe de TI.",
        ),
      ).toBeVisible();
      expect(
        screen.queryByRole("button", { name: "Tentar de novo" }),
      ).not.toBeInTheDocument();
    });
  });

  describe("notice lead time", () => {
    it("starts at 30 and says when the portal warns", () => {
      serveContracts();
      renderForm();

      expect(field("Avisar com antecedência de (dias)")).toHaveValue("30");
      expect(
        field("Avisar com antecedência de (dias)"),
      ).toHaveAccessibleDescription(
        "O portal avisa a gerente 30 dias antes da data limite.",
      );
    });

    it("refuses 29 and sends nothing", async () => {
      serveContracts();
      renderForm();
      const user = userEvent.setup({ delay: null });

      await user.clear(field("Avisar com antecedência de (dias)"));
      await user.type(field("Avisar com antecedência de (dias)"), "29");
      await user.click(save());

      expect(
        await screen.findByText("A antecedência mínima é de 30 dias."),
      ).toBeVisible();
      expect(sent).toEqual([]);
    });

    it("sends 60", async () => {
      serveContracts();
      renderForm();
      const user = userEvent.setup({ delay: null });

      await user.clear(field("Avisar com antecedência de (dias)"));
      await user.type(field("Avisar com antecedência de (dias)"), "60");
      expect(
        screen.getByText(
          "O portal avisa a gerente 60 dias antes da data limite.",
        ),
      ).toBeInTheDocument();
      await user.click(save());

      await waitFor(() => {
        expect(sent).toHaveLength(1);
      });
      expect(sent[0]).toMatchObject({ antecedenciaAvisoDias: 60 });
    });
  });

  describe("notice deadline preview", () => {
    it("shows end minus notice period without automatic renewal", () => {
      serveContracts();
      renderForm();

      expect(
        screen.getByText("Data limite de aviso calculada: 15/12/2026"),
      ).toBeInTheDocument();
      expect(
        screen.getByText("Fim da vigência − aviso prévio."),
      ).toBeInTheDocument();
    });

    it("explains the deadline with automatic renewal", () => {
      serveContracts();
      renderForm({
        ...EXAMPLE,
        avisoPrevioDias: 60,
        renovacaoAutomatica: true,
      });

      expect(
        screen.getByText("Data limite de aviso calculada: 15/11/2026"),
      ).toBeInTheDocument();
      expect(
        screen.getByText(
          "Renovação automática: último dia para avisar que não quer renovar.",
        ),
      ).toBeInTheDocument();
    });

    it("follows the edit before saving", async () => {
      serveContracts();
      renderForm();
      const user = userEvent.setup({ delay: null });

      await user.clear(field("Aviso prévio (dias)"));
      await user.type(field("Aviso prévio (dias)"), "45");
      await user.selectOptions(select("Renovação automática"), "Sim");

      expect(
        screen.getByText("Data limite de aviso calculada: 30/11/2026"),
      ).toBeInTheDocument();
      expect(
        screen.getByText(
          "Renovação automática: último dia para avisar que não quer renovar.",
        ),
      ).toBeInTheDocument();
      expect(sent).toEqual([]);
    });

    it("asks for the end date and the notice period while one is missing", async () => {
      serveContracts();
      renderForm();
      const user = userEvent.setup({ delay: null });

      await user.clear(field("Fim da vigência"));

      expect(
        screen.getByText(
          "Data limite de aviso calculada: preencha o fim da vigência e o aviso prévio.",
        ),
      ).toBeInTheDocument();
    });
  });

  describe("checks", () => {
    it("shows each missing field and sends nothing", async () => {
      serveContracts();
      renderForm({ arquivo: "CT-EX-01.pdf" });
      const user = userEvent.setup({ delay: null });

      await user.click(save());

      expect(field("Número do contrato")).toHaveAccessibleDescription(
        "Informe o número do contrato.",
      );
      expect(screen.getByText("Escolha o cliente.")).toBeVisible();
      expect(field("Início da vigência")).toHaveAccessibleDescription(
        "Informe a data no formato dd/mm/aaaa.",
      );
      expect(field("Fim da vigência")).toHaveAccessibleDescription(
        "Informe a data no formato dd/mm/aaaa.",
      );
      expect(field("Aviso prévio (dias)")).toHaveAccessibleDescription(
        "Informe o aviso prévio em dias, de 0 a 3650.",
      );
      expect(sent).toEqual([]);
    });

    it("offers a keyboard with the slash for the dates", () => {
      serveContracts();
      renderForm();

      expect(field("Início da vigência")).not.toHaveAttribute("inputmode");
      expect(field("Fim da vigência")).not.toHaveAttribute("inputmode");
      expect(field("Aviso prévio (dias)")).toHaveAttribute(
        "inputmode",
        "numeric",
      );
    });

    it("shows an excerpt with only spaces nowhere", () => {
      serveContracts();
      renderForm({ ...EXAMPLE, trechos: { cliente: "   ", numero: " " } });

      expect(screen.queryByText(/^Do contrato:/)).not.toBeInTheDocument();
    });

    it("moves the focus to the first wrong field", async () => {
      serveContracts();
      renderForm({ ...EXAMPLE, inicio: undefined, fim: undefined });
      const user = userEvent.setup({ delay: null });

      await user.click(save());

      expect(field("Início da vigência")).toHaveFocus();
    });

    it("refuses an end before the start", async () => {
      serveContracts();
      renderForm({ ...EXAMPLE, fim: "2026-01-14" });
      const user = userEvent.setup({ delay: null });

      await user.click(save());

      expect(field("Fim da vigência")).toHaveAccessibleDescription(
        "O fim da vigência não pode ser antes do início.",
      );
      expect(sent).toEqual([]);
    });
  });

  describe("saving", () => {
    it("sends the contract without the deadline and goes to the list", async () => {
      serveContracts();
      const { router } = renderForm();
      const user = userEvent.setup({ delay: null });

      await user.type(field("Volume mínimo mensal (R$)"), "12.500,00");
      await user.click(save());

      expect(await screen.findByText("Lista de contratos")).toBeVisible();
      expect(router.state.location.pathname).toBe("/contratos");
      expect(sent).toEqual([
        {
          numero: "CT-EX-01",
          clienteId: CLIENT_C9001.id,
          inicio: "2026-01-15",
          fim: "2027-01-14",
          avisoPrevioDias: 30,
          antecedenciaAvisoDias: 30,
          renovacaoAutomatica: false,
          temAditivo: false,
          volumeMinimoCentavos: 1_250_000,
          arquivo: "CT-EX-01.pdf",
          documentoId: "40000000-0000-4000-8000-000000000001",
        },
      ]);
    });

    it("reads the contracts again after saving", async () => {
      serveContracts();
      const { queryClient } = renderForm();
      queryClient.setQueryData(["contracts", "list"], { stale: true });
      const user = userEvent.setup({ delay: null });

      await user.click(save());

      await screen.findByText("Lista de contratos");
      expect(
        queryClient.getQueryState(["contracts", "list"])?.isInvalidated,
      ).toBe(true);
    });

    // E03: the dashboard box and the menu count follow the saved contract.
    it("reads the notices again after saving", async () => {
      serveContracts();
      const { queryClient } = renderForm();
      queryClient.setQueryData(["notices"], { stale: true });
      const user = userEvent.setup({ delay: null });

      await user.click(save());

      await screen.findByText("Lista de contratos");
      expect(queryClient.getQueryState(["notices"])?.isInvalidated).toBe(true);
    });

    it("shows the action in progress while saving", async () => {
      let answer: () => void = () => {};
      const answered = new Promise<void>((resolve) => {
        answer = resolve;
      });
      serveContracts();
      server.use(
        http.post(`${API_URL}/contratos`, async ({ request }) => {
          sent.push(await request.json());
          await answered;
          return HttpResponse.json(contractDetail(), { status: 201 });
        }),
      );
      renderForm();
      const user = userEvent.setup({ delay: null });

      await user.click(save());

      await waitFor(() => {
        expect(save()).toHaveAttribute("aria-busy", "true");
      });
      expect(save()).toBeDisabled();
      answer();
      expect(await screen.findByText("Lista de contratos")).toBeVisible();
    });
  });

  describe("save errors", () => {
    function refuse(status: number, extra: object) {
      return () =>
        HttpResponse.json(
          {
            type: "https://distrilux.dev/problems/x",
            title: "Refused",
            status,
            detail: "A message for developers about something else.",
            instance: "/contratos",
            requestId: "r1",
            ...extra,
          },
          { status },
        );
    }

    it("shows CONTRATO_JA_CADASTRADO on the number and keeps the form", async () => {
      serveContracts(refuse(409, { codigo: "CONTRATO_JA_CADASTRADO" }));
      renderForm();
      const user = userEvent.setup({ delay: null });

      await user.click(save());

      await waitFor(() => {
        expect(field("Número do contrato")).toHaveAccessibleDescription(
          "Já existe um contrato com este número.",
        );
      });
      expect(field("Número do contrato")).toHaveValue("CT-EX-01");
      expect(field("Fim da vigência")).toHaveValue("14/01/2027");
    });

    it.each([
      [
        "CLIENTE_NAO_ENCONTRADO",
        "O cliente escolhido não foi encontrado. Escolha o cliente de novo.",
      ],
      [
        "DOCUMENTO_NAO_ENCONTRADO",
        "O PDF deste contrato não foi encontrado. Envie o contrato de novo pela triagem.",
      ],
    ])("shows %s in a banner", async (codigo, message) => {
      serveContracts(refuse(422, { codigo }));
      renderForm();
      const user = userEvent.setup({ delay: null });

      await user.click(save());

      expect(await screen.findByText(message)).toBeVisible();
      expect(field("Número do contrato")).toHaveValue("CT-EX-01");
    });

    // IA-04: the triage's document was already confirmed, or can no longer
    // become a contract.
    it.each([
      [
        409,
        "DOCUMENTO_JA_CONFIRMADO",
        "Este documento já foi cadastrado como contrato.",
      ],
      [
        422,
        "DOCUMENTO_INVALIDO",
        "Este documento não pode mais virar contrato. Abra a triagem de novo.",
      ],
    ])(
      "shows a %i %s in a banner and keeps the values",
      async (status, codigo, message) => {
        serveContracts(refuse(status, { codigo }));
        renderForm();
        const user = userEvent.setup({ delay: null });

        await user.click(save());

        expect(await screen.findByText(message)).toBeVisible();
        expect(field("Número do contrato")).toHaveValue("CT-EX-01");
        expect(field("Fim da vigência")).toHaveValue("14/01/2027");
      },
    );

    it("clears the client the server did not find and marks Cliente", async () => {
      serveContracts(refuse(422, { codigo: "CLIENTE_NAO_ENCONTRADO" }));
      renderForm();
      const user = userEvent.setup({ delay: null });

      await user.click(save());

      await waitFor(() => {
        expect(
          screen.getByRole("searchbox", { name: "Cliente" }),
        ).toHaveFocus();
      });
      expect(screen.getByText("Escolha o cliente.")).toBeVisible();
      expect(
        screen.queryByText("Comercial Jaçanã Ltda · C9001"),
      ).not.toBeInTheDocument();
    });

    it("reads the clients again when the server did not find the chosen one", async () => {
      let reads = 0;
      serveContracts(refuse(422, { codigo: "CLIENTE_NAO_ENCONTRADO" }));
      server.use(
        http.get(`${API_URL}/clientes`, () => {
          reads += 1;
          return HttpResponse.json(clientPage());
        }),
      );
      renderForm();
      const user = userEvent.setup({ delay: null });
      await waitFor(() => {
        expect(reads).toBe(1);
      });

      await user.click(save());

      await waitFor(() => {
        expect(reads).toBe(2);
      });
    });

    it("shows a 400 about the notice period on the end date", async () => {
      serveContracts(
        refuse(400, {
          errors: [{ path: "avisoPrevioDias", message: "Too early." }],
        }),
      );
      renderForm();
      const user = userEvent.setup({ delay: null });

      await user.click(save());

      await waitFor(() => {
        expect(field("Fim da vigência")).toHaveAccessibleDescription(
          "Confira o fim da vigência: ele não pode ser antes do início, nem deixar a data limite antes do ano 1.",
        );
      });
    });

    it("shows a 400 about the end date on the end date", async () => {
      serveContracts(
        refuse(400, { errors: [{ path: "fim", message: "Too early." }] }),
      );
      renderForm();
      const user = userEvent.setup({ delay: null });

      await user.click(save());

      await waitFor(() => {
        expect(field("Fim da vigência")).toHaveAccessibleDescription(
          "Confira o fim da vigência: ele não pode ser antes do início, nem deixar a data limite antes do ano 1.",
        );
      });
    });

    it("shows a general message for an unexpected failure", async () => {
      serveContracts(refuse(500, {}));
      const { router } = renderForm();
      const user = userEvent.setup({ delay: null });

      await user.click(save());

      expect(
        await screen.findByText(
          "Não foi possível salvar o contrato. Tente de novo.",
        ),
      ).toBeVisible();
      expect(router.state.location.pathname).toBe("/conferir");
    });
  });

  it("tells the page that opened it once the contract is saved", async () => {
    serveContracts();
    const onSaved = vi.fn();
    const { router } = renderForm(EXAMPLE, undefined, onSaved);
    const user = userEvent.setup({ delay: null });

    await user.click(save());

    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/contratos");
    });
    expect(onSaved).toHaveBeenCalledOnce();
  });

  describe("discarding", () => {
    it("asks on the screen and goes to the list without sending", async () => {
      serveContracts();
      const { router } = renderForm();
      const user = userEvent.setup({ delay: null });

      await user.click(screen.getByRole("button", { name: "Descartar" }));
      const question = screen.getByRole("group", {
        name: "Descartar este contrato?",
      });
      expect(
        within(question).getByText("O que foi conferido não será salvo."),
      ).toBeVisible();
      await user.click(
        within(question).getByRole("button", { name: "Descartar" }),
      );

      expect(await screen.findByText("Lista de contratos")).toBeVisible();
      expect(router.state.location.pathname).toBe("/contratos");
      expect(sent).toEqual([]);
    });

    it("hands the discard to the page that opened it", async () => {
      serveContracts();
      const onDiscard = vi.fn();
      const { router } = renderForm(EXAMPLE, onDiscard);
      const user = userEvent.setup({ delay: null });

      await user.click(screen.getByRole("button", { name: "Descartar" }));
      await user.click(
        within(
          screen.getByRole("group", { name: "Descartar este contrato?" }),
        ).getByRole("button", { name: "Descartar" }),
      );

      expect(onDiscard).toHaveBeenCalledOnce();
      expect(router.state.location.pathname).toBe("/conferir");
      expect(sent).toEqual([]);
    });

    it("moves the focus to the question and back to Descartar", async () => {
      serveContracts();
      renderForm();
      const user = userEvent.setup({ delay: null });

      await user.click(screen.getByRole("button", { name: "Descartar" }));
      await waitFor(() => {
        expect(
          screen.getByRole("heading", { name: "Descartar este contrato?" }),
        ).toHaveFocus();
      });
      await user.click(
        screen.getByRole("button", { name: "Voltar à conferência" }),
      );

      await waitFor(() => {
        expect(screen.getByRole("button", { name: "Descartar" })).toHaveFocus();
      });
    });

    it("goes back to the review with what was typed", async () => {
      serveContracts();
      renderForm();
      const user = userEvent.setup({ delay: null });

      await user.clear(field("Número do contrato"));
      await user.type(field("Número do contrato"), "CT-EX-09");
      await user.click(screen.getByRole("button", { name: "Descartar" }));
      await user.click(
        screen.getByRole("button", { name: "Voltar à conferência" }),
      );

      expect(field("Número do contrato")).toHaveValue("CT-EX-09");
      expect(
        screen.queryByRole("group", { name: "Descartar este contrato?" }),
      ).not.toBeInTheDocument();
      expect(sent).toEqual([]);
    });
  });
});
