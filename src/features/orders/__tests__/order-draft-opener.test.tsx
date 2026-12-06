import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { StrictMode } from "react";
import { describe, expect, it, vi } from "vitest";

import { server } from "@/shared/testing/msw/server";

import { OrderDraftOpener } from "../components/order-draft-opener";
import {
  API_URL,
  CLIENTE_ID,
  ORDER_ID,
  createTestClient,
  order,
  problem,
} from "./order-test-data";
import { renderOrder } from "./render-order";

function setup(clienteId: string | null = CLIENTE_ID) {
  const onOpened = vi.fn();
  renderOrder(
    <StrictMode>
      <OrderDraftOpener
        client={createTestClient()}
        clienteId={clienteId}
        onOpened={onOpened}
      />
    </StrictMode>,
  );
  return { onOpened };
}

function answerPost(respond: () => Response) {
  const posts: unknown[] = [];
  server.use(
    http.post(`${API_URL}/pedidos`, async ({ request }) => {
      posts.push(await request.json());
      return respond();
    }),
  );
  return posts;
}

describe("OrderDraftOpener", () => {
  it("opens the draft once and hands over its id", async () => {
    const posts = answerPost(() => HttpResponse.json(order(), { status: 201 }));
    const { onOpened } = setup();

    expect(screen.getByText("Abrindo o pedido…")).toBeInTheDocument();
    await waitFor(() => {
      expect(onOpened).toHaveBeenCalledWith(ORDER_ID);
    });
    expect(posts).toEqual([{ clienteId: CLIENTE_ID }]);
    expect(onOpened).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["CLIENTE_BLOQUEADO", "Cliente bloqueado: não pode receber pedido novo."],
    ["CLIENTE_INATIVO", "Cliente inativo: não pode receber pedido novo."],
  ])("explains a client refused with %s", async (codigo, text) => {
    answerPost(() => HttpResponse.json(problem(422, codigo), { status: 422 }));
    const { onOpened } = setup();

    expect(await screen.findByText(text)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Voltar" })).toHaveAttribute(
      "href",
      `/clientes/${CLIENTE_ID}`,
    );
    expect(onOpened).not.toHaveBeenCalled();
  });

  it("says the client was not found on 404", async () => {
    answerPost(() => HttpResponse.json({}, { status: 404 }));
    setup();

    expect(
      await screen.findByText("Cliente não encontrado."),
    ).toBeInTheDocument();
  });

  it("says the client was not found without a client in the address", async () => {
    const posts = answerPost(() => HttpResponse.json(order()));
    setup(null);

    expect(
      await screen.findByText("Cliente não encontrado."),
    ).toBeInTheDocument();
    expect(posts).toEqual([]);
  });

  it("offers to try again after a failure", async () => {
    let calls = 0;
    answerPost(() => {
      calls += 1;
      return calls === 1
        ? HttpResponse.json({}, { status: 500 })
        : HttpResponse.json(order());
    });
    const { onOpened } = setup();

    expect(
      await screen.findByText(
        "Não foi possível abrir o pedido. Tente de novo.",
      ),
    ).toBeInTheDocument();
    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "Tentar de novo" }));

    await waitFor(() => {
      expect(onOpened).toHaveBeenCalledWith(ORDER_ID);
    });
  });
});
