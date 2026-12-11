import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { server } from "@/shared/testing/msw/server";

import { OrderDetail } from "../components/order-detail";
import type { Order, OrderItem } from "../types/orders";
import {
  API_URL,
  CLIENTE_ID,
  ORDER_ID,
  USER_ID,
  cabo,
  createTestClient,
  line,
  minutesAgo,
  order,
  statusChange,
  submissionProblem,
  CONTRACT_WARNING,
  withExpiredContract,
} from "./order-test-data";
import { renderOrder } from "./render-order";

// FRONT-05: the minimal order page /pedidos/:id (specs/orders: "Order page",
// "Send error and retry", "Order being sent"). FRONT-06 completes it: the way
// back, the client and salesperson line, the banners by status, the items,
// and the status history ("Order page", "Order items", "Order status
// history").

const SEND_ERROR =
  "Erro de envio. O ERP não confirmou o pedido. Use “Tentar de novo” em instantes.";

const sent = order({
  itens: [line(cabo, 2)],
  status: "ENVIADO_AO_ERP",
  numeroErp: "P-1001",
});
const withSendError = order({
  itens: [line(cabo, 2)],
  status: "ERRO_DE_ENVIO",
});

function serveOrders(...answers: (Order | Response)[]) {
  const reads = { count: 0 };
  server.use(
    http.get(`${API_URL}/pedidos/${ORDER_ID}`, () => {
      const answer = answers[Math.min(reads.count, answers.length - 1)];
      reads.count += 1;
      return answer instanceof Response ? answer : HttpResponse.json(answer);
    }),
  );
  return reads;
}

function serveSubmit(respond: () => Response) {
  const bodies: unknown[] = [];
  server.use(
    http.post(`${API_URL}/pedidos/${ORDER_ID}/enviar`, async ({ request }) => {
      bodies.push(await request.json());
      return respond();
    }),
  );
  return bodies;
}

function renderDetail(notice?: string, backTo?: string) {
  const rendered = renderOrder(
    <OrderDetail
      client={createTestClient()}
      orderId={ORDER_ID}
      notice={notice}
      backTo={backTo}
      pollIntervalMs={20}
    />,
    `/pedidos/${ORDER_ID}`,
  );
  return { ...rendered, user: userEvent.setup() };
}

describe("order page", () => {
  it("shows the number, the status, the client, and the ERP number", async () => {
    serveOrders(sent);
    renderDetail();

    expect(
      await screen.findByRole("heading", { level: 1, name: "Pedido #12" }),
    ).toBeInTheDocument();
    expect(
      within(screen.getByTestId("order-status")).getByText("Enviado ao ERP"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Construtora Exemplo Ltda" }),
    ).toHaveAttribute("href", `/clientes/${CLIENTE_ID}`);
    expect(screen.getByText("Nº no ERP: P-1001")).toBeInTheDocument();
  });

  it("does not show an ERP number the order does not have", async () => {
    serveOrders(order({ status: "RASCUNHO" }));
    renderDetail();

    expect(
      await screen.findByRole("heading", { level: 1, name: "Pedido #12" }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Nº no ERP/)).not.toBeInTheDocument();
  });

  it("shows the notice brought from the submission as information", async () => {
    serveOrders(sent);
    renderDetail("Pedido enviado ao ERP: nº P-1001");

    const notice = await screen.findByText("Pedido enviado ao ERP: nº P-1001");
    expect(notice.closest('[role="status"]')).not.toBeNull();
  });

  it("offers to keep building a draft", async () => {
    serveOrders(order({ status: "RASCUNHO" }));
    renderDetail();

    expect(
      await screen.findByRole("link", { name: "Continuar montando" }),
    ).toHaveAttribute("href", `/pedidos/${ORDER_ID}/editar`);
  });

  it("shows the sending state of an order in ENVIANDO and reads it again", async () => {
    const reads = serveOrders(
      order({
        status: "ENVIANDO",
        historico: [statusChange("ENVIANDO", minutesAgo(1))],
      }),
    );
    renderDetail();

    expect(
      await screen.findByText(
        "Não feche nem recarregue: o envio continua e não cria pedido em dobro.",
      ),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(reads.count).toBeGreaterThanOrEqual(3);
    });
  });

  it("shows a loading state while the order loads", () => {
    serveOrders(sent);
    renderDetail();

    expect(screen.getByText("Carregando pedido…")).toBeInTheDocument();
  });

  it("says the order was not found", async () => {
    serveOrders(HttpResponse.json({}, { status: 404 }));
    renderDetail();

    expect(
      await screen.findByText("Pedido não encontrado."),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Voltar" })).toHaveAttribute(
      "href",
      "/clientes",
    );
  });

  it("offers to try again when the order fails to load", async () => {
    serveOrders(HttpResponse.json({}, { status: 500 }), sent);
    const { user } = renderDetail();

    expect(
      await screen.findByText(
        "Não foi possível carregar o pedido. Tente de novo.",
      ),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Tentar de novo" }));

    expect(
      await screen.findByRole("heading", { level: 1, name: "Pedido #12" }),
    ).toBeInTheDocument();
  });
});

describe("send error on the order page", () => {
  it("explains the send error and offers to try again", async () => {
    serveOrders(withSendError);
    renderDetail();

    expect(await screen.findByText(SEND_ERROR)).toBeInTheDocument();
    expect(
      screen.getByText(
        "Tentar de novo confere no ERP antes de enviar e usa a mesma chave: não duplica.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Tentar de novo" }),
    ).toBeEnabled();
  });

  it("shows the sent order and its ERP number after a successful retry", async () => {
    serveOrders(withSendError, sent);
    const bodies = serveSubmit(() => HttpResponse.json(sent));
    const { user } = renderDetail();

    await user.click(
      await screen.findByRole("button", { name: "Tentar de novo" }),
    );

    expect(
      await screen.findByText("Pedido enviado ao ERP: nº P-1001"),
    ).toBeInTheDocument();
    expect(bodies).toEqual([
      { totalConfirmadoCentavos: withSendError.totalCentavos },
    ]);
    expect(
      within(screen.getByTestId("order-status")).getByText("Enviado ao ERP"),
    ).toBeInTheDocument();
    expect(screen.queryByText(SEND_ERROR)).not.toBeInTheDocument();
  });

  it("shows a refusal of the retry and leads back to the draft", async () => {
    serveOrders(withSendError, order({ itens: [line(cabo, 2)] }));
    serveSubmit(() =>
      HttpResponse.json(
        submissionProblem(422, "ERP_RECUSOU", {
          motivo: "produto indisponível",
        }),
        { status: 422 },
      ),
    );
    const { user } = renderDetail();

    await user.click(
      await screen.findByRole("button", { name: "Tentar de novo" }),
    );

    expect(
      await screen.findByText(
        "O ERP recusou o pedido. Motivo: produto indisponível. Ajuste o item e envie de novo.",
      ),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("link", { name: "Continuar montando" }),
    ).toBeInTheDocument();
  });
});

// FRONT-06 (US-009, RN-12): the complete order page.

const caboRl: OrderItem = {
  produtoId: cabo.id,
  codigoErp: "CB-2.5",
  descricao: "Cabo flexível 2,5 mm",
  unidade: "RL",
  quantidade: 10,
  precoUnitarioCentavos: 18_990,
  subtotalCentavos: 189_900,
};

// Order 12, sent on 02/12/2026 14:11 in Recife, newest change first.
const sentHistory: Order["historico"] = [
  {
    de: "ENVIANDO",
    para: "ENVIADO_AO_ERP",
    usuario: { id: USER_ID, nome: "Patrícia Lins" },
    motivo: "Nº ERP P-1001",
    em: "2026-12-02T17:11:00.000Z",
  },
  {
    de: "RASCUNHO",
    para: "ENVIANDO",
    usuario: { id: USER_ID, nome: "Patrícia Lins" },
    motivo: null,
    em: "2026-12-02T17:10:00.000Z",
  },
];

const sentWithHistory = order({
  status: "ENVIADO_AO_ERP",
  numeroErp: "P-1001",
  itens: [caboRl],
  historico: sentHistory,
});

function historyEntries() {
  return within(
    screen.getByRole("list", { name: "Histórico de status" }),
  ).getAllByRole("listitem");
}

describe("order page header", () => {
  it("shows the client, the salesperson, and where the order was built", async () => {
    serveOrders(sentWithHistory);
    renderDetail();

    const line = await screen.findByTestId("order-line");
    expect(line).toHaveTextContent(
      "Construtora Exemplo Ltda · Patrícia Lins · Montado no portal",
    );
    expect(
      within(line).getByRole("link", { name: "Construtora Exemplo Ltda" }),
    ).toHaveAttribute("href", `/clientes/${CLIENTE_ID}`);
  });

  it("shows the salesperson code when the name is missing", async () => {
    serveOrders(
      order({
        status: "ENVIADO_AO_ERP",
        numeroErp: "P-1001",
        vendedor: { codigoVendedor: "PATRICIA", nome: null },
      }),
    );
    renderDetail();

    expect(await screen.findByTestId("order-line")).toHaveTextContent(
      "Construtora Exemplo Ltda · PATRICIA · Montado no portal",
    );
  });

  it("goes back to the list the person came from", async () => {
    serveOrders(sentWithHistory);
    renderDetail(undefined, "/pedidos?status=ENVIADO_AO_ERP&pagina=2");

    expect(await screen.findByRole("link", { name: "Voltar" })).toHaveAttribute(
      "href",
      "/pedidos?status=ENVIADO_AO_ERP&pagina=2",
    );
  });

  it("goes back to the client's profile when the person did not come from the list", async () => {
    serveOrders(sentWithHistory);
    renderDetail();

    expect(await screen.findByRole("link", { name: "Voltar" })).toHaveAttribute(
      "href",
      `/clientes/${CLIENTE_ID}`,
    );
  });
});

describe("order page banners by status", () => {
  it("says a draft was saved and offers to keep building it", async () => {
    serveOrders(order({ status: "RASCUNHO" }));
    renderDetail();

    expect(await screen.findByText("Rascunho salvo.")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Continuar montando" }),
    ).toHaveAttribute("href", `/pedidos/${ORDER_ID}/editar`);
  });

  it("says an order was barred by credit, once, and offers to keep building it", async () => {
    serveOrders(order({ status: "BLOQUEADO_POR_CREDITO" }));
    renderDetail();

    expect(
      await screen.findAllByText("Pedido barrado: crédito insuficiente."),
    ).toHaveLength(1);
    expect(
      screen.getByRole("link", { name: "Continuar montando" }),
    ).toHaveAttribute("href", `/pedidos/${ORDER_ID}/editar`);
  });

  it("offers no way to keep building an order with a send error", async () => {
    serveOrders(withSendError);
    renderDetail();

    expect(await screen.findByText(SEND_ERROR)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Tentar de novo" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Continuar montando" }),
    ).not.toBeInTheDocument();
  });

  it.each([
    "ENVIADO_AO_ERP",
    "AGUARDANDO_FINANCEIRO",
    "APROVADO",
    "RECUSADO",
  ] as const)("shows no status banner in %s", async (status) => {
    serveOrders(order({ status, numeroErp: "P-1001" }));
    renderDetail();

    expect(
      await screen.findByRole("heading", { level: 1, name: "Pedido #12" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Rascunho salvo.")).not.toBeInTheDocument();
    expect(
      screen.queryByText("Pedido barrado: crédito insuficiente."),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Continuar montando" }),
    ).not.toBeInTheDocument();
  });
});

describe("order items", () => {
  it("lists each item with code, product, quantity, price, and subtotal, and the total", async () => {
    serveOrders(sentWithHistory);
    renderDetail();

    const table = await screen.findByRole("table", { name: "Itens" });
    const [, row] = within(table).getAllByRole("row");
    if (row === undefined) {
      throw new Error("The items table has no item row.");
    }
    for (const text of [
      "CB-2.5",
      "Cabo flexível 2,5 mm",
      "10 RL",
      "R$ 189,90",
      "R$ 1.899,00",
    ]) {
      expect(within(row).getByText(text)).toBeInTheDocument();
    }
    expect(screen.getByTestId("order-total")).toHaveTextContent(
      /^Total\s*R\$\s1\.899,00$/,
    );
  });
});

describe("order without items", () => {
  it("says the order has no items and still shows the total", async () => {
    serveOrders(order({ status: "RASCUNHO" }));
    renderDetail();

    expect(
      await screen.findByText("Nenhum item no pedido."),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("table", { name: "Itens" }),
    ).not.toBeInTheDocument();
    expect(screen.getByTestId("order-total")).toHaveTextContent(
      /^Total\s*R\$\s0,00$/,
    );
  });
});

describe("order status history", () => {
  it("shows every change, newest first, with date, time, user, and reason", async () => {
    serveOrders(sentWithHistory);
    renderDetail();

    expect(
      await screen.findByRole("heading", { name: "Histórico de status" }),
    ).toBeInTheDocument();
    const [newest, oldest] = historyEntries();
    if (newest === undefined || oldest === undefined) {
      throw new Error("The history has fewer than two changes.");
    }
    for (const text of [
      "Enviado ao ERP",
      "de",
      "Enviando",
      "02/12/2026 14:11 · Patrícia Lins",
      "Nº ERP P-1001",
    ]) {
      expect(within(newest).getByText(text)).toBeInTheDocument();
    }
    for (const text of [
      "Enviando",
      "de",
      "Rascunho",
      "02/12/2026 14:10 · Patrícia Lins",
    ]) {
      expect(within(oldest).getByText(text)).toBeInTheDocument();
    }
  });

  it("shows the newest change first whatever the order of the API", async () => {
    serveOrders({ ...sentWithHistory, historico: [...sentHistory].reverse() });
    renderDetail();

    await screen.findByRole("heading", { name: "Histórico de status" });
    const [newest] = historyEntries();
    expect(newest).toHaveTextContent("02/12/2026 14:11 · Patrícia Lins");
  });

  it("shows only the new status of a change without a previous one", async () => {
    serveOrders(order({ status: "RASCUNHO" }));
    renderDetail();

    await screen.findByRole("heading", { name: "Histórico de status" });
    const [first] = historyEntries();
    if (first === undefined) {
      throw new Error("The history has no change.");
    }
    expect(within(first).getByText("Rascunho")).toBeInTheDocument();
    expect(within(first).queryByText("de")).not.toBeInTheDocument();
    expect(first).toHaveTextContent("01/12/2026 14:00 · Patrícia Lins");
  });
});

describe("OrderDetail: expired contract", () => {
  it.each(["RASCUNHO", "BLOQUEADO_POR_CREDITO", "ERRO_DE_ENVIO"] as const)(
    "warns on an order in %s",
    async (status) => {
      serveOrders(withExpiredContract({ itens: [line(cabo, 2)], status }));
      renderDetail();

      expect(await screen.findByText(CONTRACT_WARNING)).toBeVisible();
    },
  );

  it.each([
    "ENVIANDO",
    "ENVIADO_AO_ERP",
    "AGUARDANDO_FINANCEIRO",
    "APROVADO",
    "RECUSADO",
  ] as const)("says nothing on an order in %s", async (status) => {
    serveOrders(withExpiredContract({ itens: [line(cabo, 2)], status }));
    renderDetail();

    await screen.findByRole("heading", { level: 1, name: "Pedido #12" });
    expect(screen.queryByText(CONTRACT_WARNING)).not.toBeInTheDocument();
  });

  it("says nothing when the contract is not expired", async () => {
    serveOrders(order({ itens: [line(cabo, 2)] }));
    renderDetail();

    await screen.findByRole("heading", { level: 1, name: "Pedido #12" });
    expect(screen.queryByText(/Contrato/)).not.toBeInTheDocument();
  });
});
