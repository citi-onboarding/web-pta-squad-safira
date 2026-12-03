import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { server } from "@/shared/testing/msw/server";

import { OrderDetail } from "../components/order-detail";
import type { Order } from "../types/orders";
import {
  API_URL,
  CLIENTE_ID,
  ORDER_ID,
  cabo,
  createTestClient,
  line,
  minutesAgo,
  order,
  statusChange,
  submissionProblem,
} from "./order-test-data";
import { renderOrder } from "./render-order";

// FRONT-05: the minimal order page /pedidos/:id (specs/orders: "Order page",
// "Send error and retry", "Order being sent"). FRONT-06 completes it.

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

function renderDetail(notice?: string) {
  const rendered = renderOrder(
    <OrderDetail
      client={createTestClient()}
      orderId={ORDER_ID}
      notice={notice}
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
    expect(screen.getByText("Nº no ERP")).toBeInTheDocument();
    expect(screen.getByText("P-1001")).toBeInTheDocument();
  });

  it("does not show an ERP number the order does not have", async () => {
    serveOrders(order({ status: "RASCUNHO" }));
    renderDetail();

    expect(
      await screen.findByRole("heading", { level: 1, name: "Pedido #12" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Nº no ERP")).not.toBeInTheDocument();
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
