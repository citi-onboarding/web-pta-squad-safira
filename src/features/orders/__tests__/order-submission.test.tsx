import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { formatMoney } from "@/shared/lib/format-money";
import { server } from "@/shared/testing/msw/server";

import { OrderEditor } from "../components/order-editor";
import type { Order } from "../types/orders";
import {
  API_URL,
  ORDER_ID,
  cabo,
  createTestClient,
  disjuntor,
  line,
  minutesAgo,
  order,
  productPage,
  savedOrder,
  statusChange,
  submissionProblem,
  CONTRACT_WARNING,
  withExpiredContract,
} from "./order-test-data";
import { renderOrder } from "./render-order";

// FRONT-05: what the order screen shows for each outcome of
// POST /pedidos/{id}/enviar (specs/orders: "Sending an order to the ERP",
// "Submission outcomes", "Price change confirmation", "Order being sent",
// "Send error and retry", and "Order that no longer accepts changes").

const SEARCH_LABEL = "Buscar produto por código ou descrição";
const QUANTITY_LABEL = `Quantidade de ${cabo.descricao}`;
const SENDING = "Enviando ao ERP…";
const DO_NOT_CLOSE =
  "Não feche nem recarregue: o envio continua e não cria pedido em dobro.";
const SEND_ERROR =
  "Erro de envio. O ERP não confirmou o pedido. Use “Tentar de novo” em instantes.";
const RETRY_EXPLAINED =
  "Tentar de novo confere no ERP antes de enviar e usa a mesma chave: não duplica.";

// Money as Testing Library reads it: plain spaces.
function money(cents: number): string {
  return formatMoney(cents).replace(/\s/g, " ");
}

const draft = order({ itens: [line(cabo, 2)] });
// Every send carries the total on screen (BACK-08 `totalConfirmadoCentavos`).
const confirmed = { totalConfirmadoCentavos: draft.totalCentavos };
const sent = order({
  itens: [line(cabo, 2)],
  status: "ENVIADO_AO_ERP",
  numeroErp: "P-1001",
});

function sendingOrder(since: string, older: Order["historico"] = []): Order {
  return order({
    itens: [line(cabo, 2)],
    status: "ENVIANDO",
    historico: [statusChange("ENVIANDO", since), ...older],
  });
}

// Answers GET /pedidos/:id with each order in turn, repeating the last one.
function serveOrders(...answers: Order[]) {
  const reads = { count: 0 };
  server.use(
    http.get(`${API_URL}/pedidos/${ORDER_ID}`, () => {
      const answer = answers[Math.min(reads.count, answers.length - 1)];
      reads.count += 1;
      return HttpResponse.json(answer);
    }),
  );
  return reads;
}

// Answers each submission with `respond`, and records the bodies sent.
function serveSubmit(
  respond: (attempt: number) => Response | Promise<Response>,
) {
  const bodies: unknown[] = [];
  server.use(
    http.post(`${API_URL}/pedidos/${ORDER_ID}/enviar`, async ({ request }) => {
      bodies.push(await request.json());
      return respond(bodies.length);
    }),
  );
  return bodies;
}

function refuse(
  status: 409 | 422 | 502 | 503,
  codigo: string,
  fields: Record<string, unknown> = {},
) {
  return HttpResponse.json(submissionProblem(status, codigo, fields), {
    status,
  });
}

// A promise the test resolves, to hold an answer while it looks at the screen.
function gate() {
  let open = () => {};
  const closed = new Promise<void>((resolve) => {
    open = resolve;
  });
  return { closed, open };
}

function renderEditor() {
  const rendered = renderOrder(
    <OrderEditor
      client={createTestClient()}
      orderId={ORDER_ID}
      saveDelayMs={10}
      searchDelayMs={10}
      pollIntervalMs={20}
    />,
  );
  return { ...rendered, user: userEvent.setup() };
}

async function pressSend(user: ReturnType<typeof userEvent.setup>) {
  await user.click(
    await screen.findByRole("button", { name: "Enviar ao ERP" }),
  );
}

function expectItemsLocked() {
  for (const field of screen.getAllByLabelText(QUANTITY_LABEL)) {
    expect(field).toBeDisabled();
  }
  for (const button of screen.getAllByRole("button", { name: "Remover" })) {
    expect(button).toBeDisabled();
  }
  // The − and + buttons of the phone card (FRONT-04 adjustments, PR #24).
  for (const button of screen.getAllByRole("button", {
    name: new RegExp(
      `^(Aumentar|Diminuir) quantidade de ${cabo.descricao.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
    ),
  })) {
    expect(button).toBeDisabled();
  }
  expect(screen.getByRole("searchbox", { name: SEARCH_LABEL })).toBeDisabled();
}

describe("sending an order to the ERP", () => {
  it("locks the screen while the submission runs and sends only once", async () => {
    serveOrders(draft);
    const answer = gate();
    const bodies = serveSubmit(async () => {
      await answer.closed;
      return HttpResponse.json(sent);
    });
    const { user, router } = renderEditor();

    await pressSend(user);

    const sending = await screen.findByRole("button", { name: SENDING });
    expect(sending).toBeDisabled();
    expect(screen.getByText(DO_NOT_CLOSE)).toBeInTheDocument();
    expectItemsLocked();
    expect(
      screen.getByRole("button", { name: "Salvar rascunho e sair" }),
    ).toBeDisabled();
    expect(screen.getByRole("button", { name: "Enviando…" })).toBeDisabled();

    answer.open();
    await waitFor(() => {
      expect(router.state.location.pathname).toBe(`/pedidos/${ORDER_ID}`);
    });
    expect(bodies).toEqual([confirmed]);
  });

  // FRONT-04 adjustments (PR #24) keep the search results on screen after an
  // addition, so they must lock with the items while the order is sent.
  it("locks the search results while the submission runs", async () => {
    serveOrders(draft);
    server.use(
      http.get(`${API_URL}/produtos`, () => HttpResponse.json(productPage())),
    );
    const answer = gate();
    serveSubmit(async () => {
      await answer.closed;
      return HttpResponse.json(sent);
    });
    const { user } = renderEditor();
    await user.type(
      await screen.findByRole("searchbox", { name: SEARCH_LABEL }),
      disjuntor.descricao,
    );
    const addLabel = `Adicionar ${disjuntor.descricao}`;
    for (const button of await screen.findAllByRole("button", {
      name: addLabel,
    })) {
      expect(button).toBeEnabled();
    }

    await pressSend(user);

    await screen.findByRole("button", { name: SENDING });
    for (const button of screen.getAllByRole("button", { name: addLabel })) {
      expect(button).toBeDisabled();
    }
    for (const field of screen.getAllByRole("spinbutton", {
      name: `Quantidade de ${disjuntor.descricao}`,
    })) {
      expect(field).toBeDisabled();
    }
    answer.open();
  });

  it("goes to the order page with the ERP number when the order is sent", async () => {
    serveOrders(draft);
    serveSubmit(() => HttpResponse.json(sent));
    const { user, router } = renderEditor();

    await pressSend(user);

    await waitFor(() => {
      expect(router.state.location.pathname).toBe(`/pedidos/${ORDER_ID}`);
    });
    expect(router.state.location.state).toEqual({
      notice: "Pedido enviado ao ERP: nº P-1001",
    });
  });

  it("reads the order again instead of showing an error when no answer arrives", async () => {
    const reads = serveOrders(draft, sent);
    serveSubmit(() => HttpResponse.error());
    const { user, router } = renderEditor();

    await pressSend(user);

    await waitFor(() => {
      expect(router.state.location.pathname).toBe(`/pedidos/${ORDER_ID}`);
    });
    expect(router.state.location.state).toEqual({
      notice: "Pedido enviado ao ERP: nº P-1001",
    });
    expect(reads.count).toBe(2);
    expect(
      screen.queryByText("Não foi possível enviar o pedido. Tente de novo."),
    ).not.toBeInTheDocument();
  });

  it("stays where the person went when the send finishes after they left", async () => {
    serveOrders(draft);
    const answer = gate();
    serveSubmit(async () => {
      await answer.closed;
      return HttpResponse.json(sent);
    });
    const { user, router, queryClient } = renderEditor();
    const customerPath = `/clientes/${draft.cliente.id}`;

    try {
      await pressSend(user);
      expect(
        await screen.findByRole("button", { name: SENDING }),
      ).toBeDisabled();
      await router.navigate(customerPath);
      expect(await screen.findByText("Página do cliente")).toBeInTheDocument();
    } finally {
      answer.open();
    }

    await waitFor(
      () => {
        expect(
          queryClient.getQueryData<Order>(["orders", "detail", ORDER_ID]),
        ).toMatchObject({ status: "ENVIADO_AO_ERP" });
      },
      { timeout: 3_000 },
    );
    expect(router.state.location.pathname).toBe(customerPath);
  });

  it("sends one request on a double click", async () => {
    serveOrders(draft);
    const answer = gate();
    const bodies = serveSubmit(async () => {
      await answer.closed;
      return HttpResponse.json(sent);
    });
    const { user, router } = renderEditor();

    await user.dblClick(
      await screen.findByRole("button", { name: "Enviar ao ERP" }),
    );
    answer.open();

    await waitFor(() => {
      expect(router.state.location.pathname).toBe(`/pedidos/${ORDER_ID}`);
    });
    expect(bodies).toEqual([confirmed]);
  });

  it("says the send could not be confirmed when reading the order again also fails", async () => {
    let reads = 0;
    server.use(
      http.get(`${API_URL}/pedidos/${ORDER_ID}`, () => {
        reads += 1;
        return reads === 1
          ? HttpResponse.json(draft)
          : HttpResponse.json({}, { status: 500 });
      }),
    );
    const bodies = serveSubmit((attempt) =>
      attempt === 1 ? HttpResponse.error() : HttpResponse.json(sent),
    );
    const { user, router } = renderEditor();

    await pressSend(user);

    expect(
      await screen.findByText(
        "Não foi possível confirmar o envio agora. “Tentar de novo” confere no ERP antes de enviar e não duplica.",
      ),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Tentar de novo" }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe(`/pedidos/${ORDER_ID}`);
    });
    expect(bodies).toEqual([confirmed, confirmed]);
  });

  it("says it could not send when the order is still editable after a failure without a code", async () => {
    serveOrders(draft, draft);
    serveSubmit(() => HttpResponse.json({ status: 500 }, { status: 500 }));
    const { user } = renderEditor();

    await pressSend(user);

    expect(
      await screen.findByText(
        "Não foi possível enviar o pedido. Tente de novo.",
      ),
    ).toBeInTheDocument();
    for (const field of screen.getAllByLabelText(QUANTITY_LABEL)) {
      expect(field).toBeEnabled();
    }
  });
});

describe("submission outcomes", () => {
  it("shows the limit, the total, and the excess of an order barred by credit, and reads it again", async () => {
    const barred = order({
      itens: [line(cabo, 2)],
      status: "BLOQUEADO_POR_CREDITO",
    });
    const reads = serveOrders(draft, barred);
    serveSubmit(() =>
      refuse(422, "CREDITO_INSUFICIENTE", {
        credito: order({ limiteDisponivelCentavos: 1_000_000 }).credito,
        totalCentavos: 1_250_000,
        excedenteCentavos: 250_000,
      }),
    );
    const { user } = renderEditor();

    await pressSend(user);

    const title = await screen.findByText(
      "Pedido barrado: crédito insuficiente.",
    );
    const banner = title.closest('[role="alert"]');
    if (!(banner instanceof HTMLElement)) throw new Error("No alert banner.");
    expect(within(banner).getByText("Limite disponível")).toBeInTheDocument();
    expect(within(banner).getByText(money(1_000_000))).toBeInTheDocument();
    expect(within(banner).getByText("Total do pedido")).toBeInTheDocument();
    expect(within(banner).getByText(money(1_250_000))).toBeInTheDocument();
    expect(within(banner).getByText("Passou")).toBeInTheDocument();
    expect(within(banner).getByText(money(250_000))).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Encaminhar ao financeiro/ }),
    ).not.toBeInTheDocument();
    await waitFor(() => {
      expect(reads.count).toBe(2);
    });
    expect(
      within(await screen.findByTestId("order-status")).getByText(
        "Bloqueado por crédito",
      ),
    ).toBeInTheDocument();
  });

  it.each([
    ["BLOQUEADO", "Cliente bloqueado: não pode receber pedido novo."],
    ["INATIVO", "Cliente inativo: não pode receber pedido novo."],
    [
      "NAO_ENCONTRADO",
      "Cliente não encontrado no ERP: não pode receber pedido novo.",
    ],
  ] as const)(
    "explains a client %s in the ERP",
    async (statusCliente, message) => {
      serveOrders(draft);
      serveSubmit(() => refuse(422, "CLIENTE_NAO_ATIVO", { statusCliente }));
      const { user } = renderEditor();

      await pressSend(user);

      expect(await screen.findByText(message)).toBeInTheDocument();
    },
  );

  it("shows the ERP's reason and lets the person edit the items again", async () => {
    serveOrders(draft, draft);
    serveSubmit(() =>
      refuse(422, "ERP_RECUSOU", {
        motivo: "quantidade acima do máximo por pedido",
      }),
    );
    const { user } = renderEditor();

    await pressSend(user);

    expect(
      await screen.findByText(
        "O ERP recusou o pedido. Motivo: quantidade acima do máximo por pedido. Ajuste o item e envie de novo.",
      ),
    ).toBeInTheDocument();
    for (const field of screen.getAllByLabelText(QUANTITY_LABEL)) {
      expect(field).toBeEnabled();
    }
  });

  it("asks to try again later when the credit could not be checked, in Portuguese", async () => {
    serveOrders(draft);
    serveSubmit(() => refuse(503, "CREDITO_NAO_CONFERIDO"));
    const { user } = renderEditor();

    await pressSend(user);

    expect(
      await screen.findByText(
        "Não foi possível conferir o crédito agora. Tente de novo em instantes.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("English detail for developers."),
    ).not.toBeInTheDocument();
  });

  it("shows the sending state when the order is already being sent", async () => {
    serveOrders(draft, sendingOrder(minutesAgo(1)));
    serveSubmit(() => refuse(409, "JA_EM_ENVIO", { statusPedido: "ENVIANDO" }));
    const { user } = renderEditor();

    await pressSend(user);

    expect(await screen.findByText(DO_NOT_CLOSE)).toBeInTheDocument();
    expect(screen.getAllByText(SENDING).length).toBeGreaterThan(0);
  });

  it("shows the sending state from the refusal when the order cannot be read again, and reads it again", async () => {
    let reads = 0;
    server.use(
      http.get(`${API_URL}/pedidos/${ORDER_ID}`, () => {
        reads += 1;
        if (reads === 1) return HttpResponse.json(draft);
        if (reads === 2) return HttpResponse.json({}, { status: 500 });
        return HttpResponse.json(sendingOrder(minutesAgo(1)));
      }),
    );
    serveSubmit(() => refuse(409, "JA_EM_ENVIO", { statusPedido: "ENVIANDO" }));
    const { user } = renderEditor();

    await pressSend(user);

    expect(await screen.findByText(DO_NOT_CLOSE)).toBeInTheDocument();
    await waitFor(() => {
      expect(reads).toBeGreaterThanOrEqual(3);
    });
  });

  it("goes to the order page when the order read after a refusal is already in the ERP", async () => {
    serveOrders(draft, sent);
    serveSubmit(() => refuse(409, "JA_EM_ENVIO", { statusPedido: "ENVIANDO" }));
    const { user, router } = renderEditor();

    await pressSend(user);

    await waitFor(() => {
      expect(router.state.location.pathname).toBe(`/pedidos/${ORDER_ID}`);
    });
    expect(router.state.location.state).toEqual({
      notice: "Pedido enviado ao ERP: nº P-1001",
    });
  });

  it("drops the ERP's refusal once the order changes", async () => {
    serveOrders(draft, draft);
    serveSubmit(() =>
      refuse(422, "ERP_RECUSOU", {
        motivo: "quantidade acima do máximo por pedido",
      }),
    );
    server.use(
      http.put(`${API_URL}/pedidos/${ORDER_ID}/itens`, () =>
        HttpResponse.json(savedOrder(draft, [line(cabo, 1)])),
      ),
    );
    const { user } = renderEditor();
    const refusal =
      "O ERP recusou o pedido. Motivo: quantidade acima do máximo por pedido. Ajuste o item e envie de novo.";

    await pressSend(user);
    expect(await screen.findByText(refusal)).toBeInTheDocument();
    const [field] = screen.getAllByLabelText(QUANTITY_LABEL);
    if (!field) throw new Error("No quantity field.");
    await user.clear(field);
    await user.type(field, "1");

    await waitFor(() => {
      expect(screen.queryByText(refusal)).not.toBeInTheDocument();
    });
  });

  it("asks to try again later when the prices could not be checked", async () => {
    serveOrders(draft, draft);
    serveSubmit(() => refuse(503, "PRECOS_NAO_CONFERIDOS"));
    const { user } = renderEditor();

    await pressSend(user);

    expect(
      await screen.findByText(
        "Não foi possível conferir os preços no ERP agora. Tente de novo em instantes.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Enviar ao ERP" })).toBeEnabled();
  });

  it("lists an unavailable product with a button to remove it", async () => {
    serveOrders(draft, draft);
    serveSubmit(() =>
      refuse(422, "PRODUTO_INDISPONIVEL", {
        produtos: [{ produto: cabo.codigoErp, descricao: cabo.descricao }],
      }),
    );
    const { user } = renderEditor();

    await pressSend(user);

    expect(
      await screen.findByText(
        "Produto indisponível no ERP. Remova o item para enviar o pedido.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(`${cabo.descricao} (${cabo.codigoErp})`),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: `Remover ${cabo.descricao}` }),
    ).toBeEnabled();
  });

  it("removes an unavailable product from the message and keeps the others listed", async () => {
    const both = order({ itens: [line(cabo, 2), line(disjuntor, 1)] });
    serveOrders(both, both);
    serveSubmit(() =>
      refuse(422, "PRODUTO_INDISPONIVEL", {
        produtos: [
          { produto: cabo.codigoErp, descricao: cabo.descricao },
          { produto: disjuntor.codigoErp, descricao: disjuntor.descricao },
        ],
      }),
    );
    const puts: unknown[] = [];
    server.use(
      http.put(`${API_URL}/pedidos/${ORDER_ID}/itens`, async ({ request }) => {
        puts.push(await request.json());
        return HttpResponse.json(savedOrder(both, [line(disjuntor, 1)]));
      }),
    );
    const { user } = renderEditor();

    await pressSend(user);
    expect(
      await screen.findByText(
        "Produtos indisponíveis no ERP. Remova os itens para enviar o pedido.",
      ),
    ).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: `Remover ${cabo.descricao}` }),
    );

    await waitFor(() => {
      expect(puts).toEqual([
        { itens: [{ produtoId: disjuntor.id, quantidade: 1 }] },
      ]);
    });
    expect(
      await screen.findByText(
        "Produto indisponível no ERP. Remova o item para enviar o pedido.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(`${cabo.descricao} (${cabo.codigoErp})`),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText(`${disjuntor.descricao} (${disjuntor.codigoErp})`),
    ).toBeInTheDocument();
  });

  it("drops the unavailable products message once none of them is in the order", async () => {
    const both = order({ itens: [line(cabo, 2), line(disjuntor, 1)] });
    serveOrders(both, both);
    serveSubmit(() =>
      refuse(422, "PRODUTO_INDISPONIVEL", {
        produtos: [
          { produto: disjuntor.codigoErp, descricao: disjuntor.descricao },
        ],
      }),
    );
    server.use(
      http.put(`${API_URL}/pedidos/${ORDER_ID}/itens`, () =>
        HttpResponse.json(savedOrder(both, [line(cabo, 2)])),
      ),
    );
    const { user } = renderEditor();
    const message =
      "Produto indisponível no ERP. Remova o item para enviar o pedido.";

    await pressSend(user);
    expect(await screen.findByText(message)).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: `Remover ${disjuntor.descricao}` }),
    );

    await waitFor(() => {
      expect(screen.queryByText(message)).not.toBeInTheDocument();
    });
    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Enviar ao ERP" }),
      ).toBeEnabled();
    });
  });

  it("unlocks the items to remove an unavailable product after a send error", async () => {
    serveOrders(
      order({ itens: [line(cabo, 2)], status: "ERRO_DE_ENVIO" }),
      draft,
    );
    serveSubmit(() =>
      refuse(422, "PRODUTO_INDISPONIVEL", {
        produtos: [{ produto: cabo.codigoErp, descricao: cabo.descricao }],
      }),
    );
    const { user } = renderEditor();

    await user.click(
      await screen.findByRole("button", { name: "Tentar de novo" }),
    );

    expect(
      await screen.findByRole("button", { name: `Remover ${cabo.descricao}` }),
    ).toBeEnabled();
    for (const field of screen.getAllByLabelText(QUANTITY_LABEL)) {
      expect(field).toBeEnabled();
    }
  });

  it("says the order has no items when the API finds none", async () => {
    serveOrders(draft, draft);
    serveSubmit(() => refuse(422, "PEDIDO_SEM_ITENS"));
    const { user } = renderEditor();

    await pressSend(user);

    expect(
      await screen.findByText(
        "O pedido está sem itens. Adicione pelo menos um item para enviar.",
      ),
    ).toBeInTheDocument();
  });

  it("follows an order that went to finance and offers to view it", async () => {
    serveOrders(
      draft,
      order({ itens: [line(cabo, 2)], status: "AGUARDANDO_FINANCEIRO" }),
    );
    serveSubmit(() =>
      refuse(409, "ENVIO_NAO_PERMITIDO", {
        statusPedido: "AGUARDANDO_FINANCEIRO",
      }),
    );
    const { user } = renderEditor();

    await pressSend(user);

    expect(
      await screen.findByText("Este pedido não pode mais ser alterado."),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver pedido" })).toHaveAttribute(
      "href",
      `/pedidos/${ORDER_ID}`,
    );
  });

  it("says the order cannot be sent here when it is with finance and cannot be read again", async () => {
    let reads = 0;
    server.use(
      http.get(`${API_URL}/pedidos/${ORDER_ID}`, () => {
        reads += 1;
        return reads === 1
          ? HttpResponse.json(draft)
          : HttpResponse.json({}, { status: 500 });
      }),
    );
    serveSubmit(() =>
      refuse(409, "ENVIO_NAO_PERMITIDO", {
        statusPedido: "AGUARDANDO_FINANCEIRO",
      }),
    );
    const { user } = renderEditor();

    await pressSend(user);

    expect(
      await screen.findByText(
        "Este pedido não pode ser enviado por aqui: está “Aguardando financeiro”.",
      ),
    ).toBeInTheDocument();
  });

  it("does not take a success answer without an ERP number as a sent order", async () => {
    const reads = serveOrders(draft, draft);
    serveSubmit(() => HttpResponse.json(draft));
    const { user, router } = renderEditor();

    await pressSend(user);

    expect(
      await screen.findByText(
        "Não foi possível enviar o pedido. Tente de novo.",
      ),
    ).toBeInTheDocument();
    expect(reads.count).toBeGreaterThanOrEqual(2);
    expect(router.state.location.pathname).not.toBe(`/pedidos/${ORDER_ID}`);
  });

  it("shows an order already sent like any sent order, because the API answers 200", async () => {
    // The screen still shows a draft, sent meanwhile from another tab: the
    // API answers with the order and its ERP number, without sending it again.
    serveOrders(draft);
    serveSubmit(() => HttpResponse.json(sent));
    const { user, router } = renderEditor();

    await pressSend(user);

    await waitFor(() => {
      expect(router.state.location.pathname).toBe(`/pedidos/${ORDER_ID}`);
    });
    expect(router.state.location.state).toEqual({
      notice: "Pedido enviado ao ERP: nº P-1001",
    });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});

describe("price change confirmation", () => {
  const pricesChanged = (count: 1 | 2) =>
    refuse(409, "PRECOS_MUDARAM", {
      itens: [
        {
          produto: "Cabo flexível",
          antesCentavos: 10_000,
          agoraCentavos: 12_500,
        },
        ...(count === 2
          ? [
              {
                produto: "Disjuntor",
                antesCentavos: 4_000,
                agoraCentavos: 4_500,
              },
            ]
          : []),
      ],
      totalAnteriorCentavos: 10_000,
      novoTotalCentavos: 12_500,
    });

  it("lists each changed price and both totals", async () => {
    serveOrders(draft);
    serveSubmit(() => pricesChanged(1));
    const { user } = renderEditor();

    await pressSend(user);

    const dialog = await screen.findByRole("dialog", {
      name: "Preços mudaram no ERP",
    });
    expect(
      within(dialog).getByText(
        "Desde que o pedido foi montado, o preço de tabela de 1 item mudou. Confira antes de enviar.",
      ),
    ).toBeInTheDocument();
    const table = within(dialog).getByRole("table");
    for (const header of ["Produto", "Antes", "Agora"]) {
      expect(
        within(table).getByRole("columnheader", { name: header }),
      ).toBeInTheDocument();
    }
    const row = within(table).getByText("Cabo flexível").closest("tr");
    if (!row) throw new Error("No row for the product.");
    expect(within(row).getByText(money(10_000))).toBeInTheDocument();
    expect(within(row).getByText(money(12_500))).toBeInTheDocument();
    expect(within(dialog).getByText("Total anterior")).toBeInTheDocument();
    expect(within(dialog).getByText("Novo total")).toBeInTheDocument();
  });

  it("counts more than one changed item in the plural", async () => {
    serveOrders(draft);
    serveSubmit(() => pricesChanged(2));
    const { user } = renderEditor();

    await pressSend(user);

    expect(
      await screen.findByText(
        "Desde que o pedido foi montado, o preço de tabela de 2 itens mudou. Confira antes de enviar.",
      ),
    ).toBeInTheDocument();
  });

  it("explains a confirmed total out of date when no price changed", async () => {
    serveOrders(draft);
    serveSubmit(() =>
      refuse(409, "PRECOS_MUDARAM", {
        itens: [],
        totalAnteriorCentavos: 10_000,
        novoTotalCentavos: 12_500,
      }),
    );
    const { user } = renderEditor();

    await pressSend(user);

    const dialog = await screen.findByRole("dialog", {
      name: "Preços mudaram no ERP",
    });
    expect(
      within(dialog).getByText(
        "O total do pedido mudou desde a sua confirmação. Confira o novo total antes de enviar.",
      ),
    ).toBeInTheDocument();
    expect(within(dialog).queryByRole("table")).not.toBeInTheDocument();
    expect(within(dialog).getByText("Novo total")).toBeInTheDocument();
    expect(within(dialog).getByText(money(12_500))).toBeInTheDocument();
  });

  it("sends the new total only after the confirmation, and stays open while it runs", async () => {
    serveOrders(draft);
    const answer = gate();
    const bodies = serveSubmit(async (attempt) => {
      if (attempt === 1) return pricesChanged(1);
      await answer.closed;
      return HttpResponse.json(sent);
    });
    const { user, router } = renderEditor();

    await pressSend(user);
    await user.click(
      await screen.findByRole("button", {
        name: "Confirmar novos preços e enviar",
      }),
    );

    await waitFor(() => {
      expect(bodies).toEqual([confirmed, { totalConfirmadoCentavos: 12_500 }]);
    });
    await user.keyboard("{Escape}");
    expect(
      screen.getByRole("dialog", { name: "Preços mudaram no ERP" }),
    ).toBeInTheDocument();

    answer.open();
    await waitFor(() => {
      expect(router.state.location.pathname).toBe(`/pedidos/${ORDER_ID}`);
    });
  });

  it("goes back to the order without sending and reads it again", async () => {
    const reads = serveOrders(draft);
    const bodies = serveSubmit(() => pricesChanged(1));
    const { user } = renderEditor();

    await pressSend(user);
    await user.click(
      await screen.findByRole("button", { name: "Voltar ao pedido" }),
    );

    await waitFor(() => {
      expect(
        screen.queryByRole("dialog", { name: "Preços mudaram no ERP" }),
      ).not.toBeInTheDocument();
    });
    expect(bodies).toEqual([confirmed]);
    await waitFor(() => {
      expect(reads.count).toBeGreaterThanOrEqual(2);
    });
  });
});

describe("order being sent", () => {
  it("keeps the sending state after a reload and reads the order every few seconds", async () => {
    const reads = serveOrders(sendingOrder(minutesAgo(1)));
    renderEditor();

    expect(await screen.findByText(DO_NOT_CLOSE)).toBeInTheDocument();
    expect(screen.getAllByText(SENDING).length).toBeGreaterThan(0);
    expectItemsLocked();
    await waitFor(() => {
      expect(reads.count).toBeGreaterThanOrEqual(3);
    });
    expect(
      screen.queryByText("O envio está demorando."),
    ).not.toBeInTheDocument();
  });

  it("follows the order to its page when the send finishes", async () => {
    serveOrders(sendingOrder(minutesAgo(1)), sendingOrder(minutesAgo(1)), sent);
    const { router } = renderEditor();

    await waitFor(() => {
      expect(router.state.location.pathname).toBe(`/pedidos/${ORDER_ID}`);
    });
    expect(router.state.location.state).toEqual({
      notice: "Pedido enviado ao ERP: nº P-1001",
    });
  });

  it("offers to try again after 3 minutes in ENVIANDO", async () => {
    serveOrders(sendingOrder(minutesAgo(4)));
    const bodies = serveSubmit(() => HttpResponse.json(sent));
    const { user } = renderEditor();

    expect(
      await screen.findByText("O envio está demorando."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Tentar de novo" }));

    await waitFor(() => {
      expect(bodies).toEqual([confirmed]);
    });
  });

  it("goes to the order page once when a retry answer and the status change arrive together", async () => {
    let posted = false;
    server.use(
      http.get(`${API_URL}/pedidos/${ORDER_ID}`, () =>
        HttpResponse.json(posted ? sent : sendingOrder(minutesAgo(4))),
      ),
    );
    serveSubmit(() => {
      posted = true;
      return HttpResponse.json(sent);
    });
    const { user, router } = renderEditor();
    const pushes: string[] = [];
    router.subscribe((state) => {
      if (
        state.historyAction === "PUSH" &&
        !pushes.includes(state.location.key)
      ) {
        pushes.push(state.location.key);
      }
    });

    await user.click(
      await screen.findByRole("button", { name: "Tentar de novo" }),
    );

    await waitFor(() => {
      expect(router.state.location.pathname).toBe(`/pedidos/${ORDER_ID}`);
    });
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(pushes).toHaveLength(1);
  });

  it("counts the 3 minutes by date, whatever order the history comes in", async () => {
    serveOrders(
      order({
        itens: [line(cabo, 2)],
        status: "ENVIANDO",
        historico: [
          statusChange("ENVIANDO", minutesAgo(10)),
          statusChange("ERRO_DE_ENVIO", minutesAgo(2), "ENVIANDO"),
          statusChange("ENVIANDO", minutesAgo(1), "ERRO_DE_ENVIO"),
        ],
      }),
    );
    renderEditor();

    expect(await screen.findByText(DO_NOT_CLOSE)).toBeInTheDocument();
    expect(
      screen.queryByText("O envio está demorando."),
    ).not.toBeInTheDocument();
  });

  it("counts the 3 minutes by the server's clock, not the browser's", async () => {
    // The browser's clock is 5 minutes ahead of the server's: the order
    // entered ENVIANDO 1 minute ago by the server's clock.
    const ahead = 5 * 60_000;
    server.use(
      http.get(`${API_URL}/pedidos/${ORDER_ID}`, () =>
        HttpResponse.json(sendingOrder(minutesAgo(6)), {
          headers: { Date: new Date(Date.now() - ahead).toUTCString() },
        }),
      ),
    );
    renderEditor();

    expect(await screen.findByText(DO_NOT_CLOSE)).toBeInTheDocument();
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(
      screen.queryByText("O envio está demorando."),
    ).not.toBeInTheDocument();
  });

  it("counts the 3 minutes from the latest change to ENVIANDO in the history", async () => {
    serveOrders(
      sendingOrder(minutesAgo(1), [
        statusChange("ERRO_DE_ENVIO", minutesAgo(2), "ENVIANDO"),
        statusChange("ENVIANDO", minutesAgo(10)),
      ]),
    );
    renderEditor();

    expect(await screen.findByText(DO_NOT_CLOSE)).toBeInTheDocument();
    expect(
      screen.queryByText("O envio está demorando."),
    ).not.toBeInTheDocument();
  });
});

describe("send error and retry", () => {
  it("explains the send error without saying the order was not created", async () => {
    serveOrders(
      draft,
      order({ itens: [line(cabo, 2)], status: "ERRO_DE_ENVIO" }),
    );
    serveSubmit(() => refuse(502, "ERRO_DE_ENVIO"));
    const { user } = renderEditor();

    await pressSend(user);

    expect(await screen.findByText(SEND_ERROR)).toBeInTheDocument();
    expect(screen.getByText(RETRY_EXPLAINED)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Tentar de novo" }),
    ).toBeEnabled();
    expect(screen.queryByText(/não foi criado no ERP/)).not.toBeInTheDocument();
  });

  it("locks the items of an order with a send error and saves nothing", async () => {
    serveOrders(order({ itens: [line(cabo, 2)], status: "ERRO_DE_ENVIO" }));
    const puts: unknown[] = [];
    server.use(
      http.put(`${API_URL}/pedidos/${ORDER_ID}/itens`, async ({ request }) => {
        puts.push(await request.json());
        return HttpResponse.json(draft);
      }),
    );
    renderEditor();

    expect(await screen.findByText(SEND_ERROR)).toBeInTheDocument();
    expectItemsLocked();
    expect(
      screen.getByRole("button", { name: "Enviar ao ERP" }),
    ).toBeDisabled();
    expect(
      screen.getByText("Use “Tentar de novo” para reenviar o pedido."),
    ).toBeInTheDocument();
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(puts).toEqual([]);
  });

  it("sends again with the same route and follows a successful retry", async () => {
    serveOrders(order({ itens: [line(cabo, 2)], status: "ERRO_DE_ENVIO" }));
    const bodies = serveSubmit(() => HttpResponse.json(sent));
    const { user, router } = renderEditor();

    await user.click(
      await screen.findByRole("button", { name: "Tentar de novo" }),
    );

    await waitFor(() => {
      expect(router.state.location.pathname).toBe(`/pedidos/${ORDER_ID}`);
    });
    expect(bodies).toEqual([confirmed]);
    expect(router.state.location.state).toEqual({
      notice: "Pedido enviado ao ERP: nº P-1001",
    });
  });

  // BACK-08: after an inconclusive reconciliation the refusal keeps the order
  // in ERRO_DE_ENVIO with its items locked, so only a retry can move it on.
  it.each([
    [
      "ERP_RECUSOU",
      { motivo: "quantidade acima do máximo por pedido" },
      "O ERP recusou o pedido. Motivo: quantidade acima do máximo por pedido.",
    ],
    [
      "PRODUTO_INDISPONIVEL",
      { produtos: [{ produto: cabo.codigoErp, descricao: cabo.descricao }] },
      "Produto indisponível no ERP.",
    ],
    [
      "CREDITO_NAO_CONFERIDO",
      {},
      "Não foi possível conferir o crédito agora. Tente de novo em instantes.",
    ],
  ])(
    "keeps offering to try again when a retry answers %s and the order stays in ERRO_DE_ENVIO",
    async (codigo, fields, reason) => {
      const failed = order({ itens: [line(cabo, 2)], status: "ERRO_DE_ENVIO" });
      serveOrders(failed);
      serveSubmit(() => refuse(422, codigo, fields));
      const { user } = renderEditor();

      await user.click(
        await screen.findByRole("button", { name: "Tentar de novo" }),
      );

      expect(await screen.findByText(reason)).toBeInTheDocument();
      expect(screen.getByText(SEND_ERROR)).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Tentar de novo" }),
      ).toBeEnabled();
      expect(screen.queryByText(/Ajuste o item|Remova o/)).toBeNull();
      expect(
        screen.queryByRole("button", { name: `Remover ${cabo.descricao}` }),
      ).toBeNull();
    },
  );
});

describe("OrderEditor: CONTRATO_VENCIDO refusal", () => {
  const expired = withExpiredContract({ itens: [line(cabo, 2)] });
  const refusal = () =>
    refuse(422, "CONTRATO_VENCIDO", { contratoVencidoEm: "2026-12-09" });

  it("reads the order again and warns once", async () => {
    const reads = serveOrders(draft, expired);
    serveSubmit(refusal);
    const { user } = renderEditor();

    await pressSend(user);

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Enviar ao ERP" }),
      ).toBeDisabled();
    });
    expect(screen.getAllByText(CONTRACT_WARNING)).toHaveLength(1);
    expect(reads.count).toBe(2);
    expect(screen.queryByText(/crédito insuficiente/)).not.toBeInTheDocument();
    expect(
      screen.queryByText("English detail for developers."),
    ).not.toBeInTheDocument();
  });

  it("warns with the refusal's date when the order cannot be read", async () => {
    let reads = 0;
    server.use(
      http.get(`${API_URL}/pedidos/${ORDER_ID}`, () => {
        reads += 1;
        return reads === 1
          ? HttpResponse.json(draft)
          : new HttpResponse(null, { status: 500 });
      }),
    );
    serveSubmit(refusal);
    const { user } = renderEditor();

    await pressSend(user);

    expect(await screen.findByText(CONTRACT_WARNING)).toBeVisible();
  });

  it("warns once before the send error when the order stays locked", async () => {
    const locked = withExpiredContract({
      itens: [line(cabo, 2)],
      status: "ERRO_DE_ENVIO",
    });
    const reads = serveOrders(locked);
    serveSubmit(refusal);
    const { user } = renderEditor();

    await user.click(
      await screen.findByRole("button", { name: "Tentar de novo" }),
    );

    await waitFor(() => {
      expect(reads.count).toBe(2);
    });
    expect(screen.getAllByText(CONTRACT_WARNING)).toHaveLength(1);
    expect(screen.getByText(SEND_ERROR)).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Tentar de novo" }),
    ).toBeEnabled();
  });

  it("sends after the renewal is read", async () => {
    serveOrders(expired, draft);
    const bodies = serveSubmit(() => HttpResponse.json(sent));
    const { user, queryClient } = renderEditor();
    await screen.findByText(CONTRACT_WARNING);

    await queryClient.refetchQueries();
    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Enviar ao ERP" }),
      ).toBeEnabled();
    });
    await pressSend(user);

    await waitFor(() => {
      expect(bodies).toEqual([confirmed]);
    });
  });
});
