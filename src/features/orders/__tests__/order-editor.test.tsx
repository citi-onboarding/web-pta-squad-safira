import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { formatMoney } from "@/shared/lib/format-money";
import { server } from "@/shared/testing/msw/server";

import { OrderEditor } from "../components/order-editor";
import type { Order, OrderItemLine, ProductListItem } from "../types/orders";
import {
  API_URL,
  CLIENTE_ID,
  ORDER_ID,
  cabo,
  createTestClient,
  disjuntor,
  line,
  order,
  problem,
  product,
  productPage,
  savedOrder,
  CONTRACT_WARNING,
  withExpiredContract,
} from "./order-test-data";
import { renderOrder } from "./render-order";

const SEARCH_LABEL = "Buscar produto por código ou descrição";

// The screen writes money with a non-breaking space; Testing Library reads
// the page with plain spaces, so the expected text uses them too.
function money(cents: number): string {
  return formatMoney(cents).replace(/\s/g, " ");
}

function serveOrder(answer: Order | Response) {
  server.use(
    http.get(`${API_URL}/pedidos/${ORDER_ID}`, () =>
      answer instanceof Response ? answer : HttpResponse.json(answer),
    ),
  );
}

// Answers every save with the order the API would return for the lines,
// unless the test gives another answer.
function servePut(
  base: Order,
  respond?: (itens: OrderItemLine[]) => Response | undefined,
) {
  const bodies: OrderItemLine[][] = [];
  const catalog = new Map(
    [cabo, disjuntor, ...Array.from({ length: 70 }, (_, i) => product(i))].map(
      (item) => [item.id, item],
    ),
  );
  server.use(
    http.put(`${API_URL}/pedidos/${ORDER_ID}/itens`, async ({ request }) => {
      const { itens } = (await request.json()) as { itens: OrderItemLine[] };
      bodies.push(itens);
      const custom = respond?.(itens);
      if (custom) return custom;
      return HttpResponse.json(
        savedOrder(
          base,
          itens.map((item) => {
            const known = catalog.get(item.produtoId);
            if (!known) throw new Error("Unknown product in the test.");
            return line(known, item.quantidade);
          }),
        ),
      );
    }),
  );
  return bodies;
}

function serveProducts(itens: ProductListItem[]) {
  const searches: (string | null)[] = [];
  server.use(
    http.get(`${API_URL}/produtos`, ({ request }) => {
      searches.push(new URL(request.url).searchParams.get("busca"));
      return HttpResponse.json(productPage(itens));
    }),
  );
  return searches;
}

function setup({
  base = order(),
  saveDelayMs = 10,
}: { base?: Order; saveDelayMs?: number } = {}) {
  serveOrder(base);
  const rendered = renderOrder(
    <OrderEditor
      client={createTestClient()}
      orderId={ORDER_ID}
      saveDelayMs={saveDelayMs}
      searchDelayMs={10}
    />,
  );
  return { ...rendered, user: userEvent.setup() };
}

const itemsTable = () => screen.getByRole("table", { name: "Itens do pedido" });
const resultsTable = () =>
  screen.getByRole("table", { name: "Produtos encontrados" });

function resultRow(code: string) {
  const row = within(resultsTable()).getByText(code).closest("tr");
  if (!row) throw new Error(`No result row for ${code}.`);
  return within(row);
}

async function addProduct(
  user: ReturnType<typeof userEvent.setup>,
  code: string,
  quantity: string,
  term = code,
) {
  const field = await screen.findByRole("searchbox", { name: SEARCH_LABEL });
  await user.clear(field);
  await user.type(field, term);
  await waitFor(() => {
    expect(within(resultsTable()).getByText(code)).toBeInTheDocument();
  });
  const row = resultRow(code);
  const quantityField = row.getByRole("spinbutton", {
    name: /^Quantidade de /,
  });
  await user.clear(quantityField);
  if (quantity !== "") await user.type(quantityField, quantity);
  await user.click(row.getByRole("button", { name: /^Adicionar / }));
}

// Like addProduct, but the term arrives at once, as when pasted: with 50
// lines on the screen, each keystroke re-renders them all. For tests where
// how the term is typed does not matter.
async function pasteProduct(
  user: ReturnType<typeof userEvent.setup>,
  code: string,
  quantity: string,
  term = code,
) {
  const field = await screen.findByRole("searchbox", { name: SEARCH_LABEL });
  await user.clear(field);
  await user.paste(term);
  // 50 lines make each render slow under coverage; the 1 s default wait for
  // the results is what failed, not the test's own limit.
  await waitFor(
    () => {
      expect(within(resultsTable()).getByText(code)).toBeInTheDocument();
    },
    { timeout: 5_000 },
  );
  const row = resultRow(code);
  const quantityField = row.getByRole("spinbutton", {
    name: /^Quantidade de /,
  });
  await user.clear(quantityField);
  await user.type(quantityField, quantity);
  await user.click(row.getByRole("button", { name: /^Adicionar / }));
}

describe("order screen header", () => {
  it("shows the back link, the title, the status, and the save time", async () => {
    setup();

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Novo pedido · Construtora Exemplo Ltda",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", {
        name: "Voltar para Construtora Exemplo Ltda",
      }),
    ).toHaveAttribute("href", `/clientes/${CLIENTE_ID}`);
    expect(screen.getByTestId("order-status")).toHaveTextContent("Rascunho");
    expect(
      screen.getByText("Rascunho #12 salvo automaticamente às 14:05"),
    ).toBeInTheDocument();
  });

  it("keeps the summary below the fixed header when it stays in place", async () => {
    setup();

    const summary = await screen.findByRole("region", {
      name: "Resumo do pedido",
    });
    // The header is h-16 and stays in place from tablet width up (app-shell).
    expect(summary.parentElement).toHaveClass("md:sticky", "md:top-20");
  });

  it("shows a loading state while the order loads", () => {
    setup();

    expect(screen.getByText("Carregando pedido…")).toBeInTheDocument();
  });

  it("says the order was not found", async () => {
    renderOrder(<OrderEditor client={createTestClient()} orderId={ORDER_ID} />);
    serveOrder(HttpResponse.json({}, { status: 404 }));

    expect(
      await screen.findByText("Pedido não encontrado."),
    ).toBeInTheDocument();
  });

  it("offers to try again when the order fails to load", async () => {
    let calls = 0;
    server.use(
      http.get(`${API_URL}/pedidos/${ORDER_ID}`, () => {
        calls += 1;
        return calls === 1
          ? HttpResponse.json({}, { status: 500 })
          : HttpResponse.json(order());
      }),
    );
    renderOrder(<OrderEditor client={createTestClient()} orderId={ORDER_ID} />);

    expect(
      await screen.findByText(
        "Não foi possível carregar o pedido. Tente de novo.",
      ),
    ).toBeInTheDocument();
    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "Tentar de novo" }));

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Novo pedido · Construtora Exemplo Ltda",
      }),
    ).toBeInTheDocument();
  });
});

describe("order that no longer accepts changes", () => {
  it("shows only the message, the back link, and the link to the order", async () => {
    setup({ base: order({ status: "ENVIADO_AO_ERP" }) });

    expect(
      await screen.findByText("Este pedido não pode mais ser alterado."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", {
        name: "Voltar para Construtora Exemplo Ltda",
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver pedido" })).toHaveAttribute(
      "href",
      `/pedidos/${ORDER_ID}`,
    );
    expect(
      screen.queryByRole("button", { name: "Enviar ao ERP" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("searchbox", { name: SEARCH_LABEL }),
    ).not.toBeInTheDocument();
  });
});

describe("product search", () => {
  it("finds a typo across the catalog without a request for each term", async () => {
    const tape = { ...product(30), descricao: "Fita isolante" };
    const firstPage = Array.from({ length: 20 }, (_, index) => product(index));
    const requests: { page: string | null; term: string | null }[] = [];
    server.use(
      http.get(`${API_URL}/produtos`, ({ request }) => {
        const params = new URL(request.url).searchParams;
        const page = params.get("pagina");
        const term = params.get("busca");
        requests.push({ page, term });
        const items = term === null ? (page === "2" ? [tape] : firstPage) : [];
        return HttpResponse.json({
          ...productPage(items),
          pagina: Number(page ?? 1),
          total: 21,
        });
      }),
    );
    const { user } = setup();
    const field = await screen.findByRole("searchbox", { name: SEARCH_LABEL });
    await user.type(field, "futa");
    const matches = await screen.findByRole("table", {
      name: "Produtos encontrados",
    });
    expect(within(matches).getByText(tape.descricao)).toBeInTheDocument();
    await user.clear(field);
    await user.type(field, tape.codigoErp.toLowerCase());
    await waitFor(() =>
      expect(
        within(resultsTable()).getByText(tape.codigoErp),
      ).toBeInTheDocument(),
    );
    expect(requests).toEqual([
      { page: "1", term: null },
      { page: "2", term: null },
    ]);
  });

  it("loads a catalog of exactly fifty product pages", async () => {
    const catalog = Array.from({ length: 1000 }, (_, index) => product(index));
    const pages: number[] = [];
    server.use(
      http.get(`${API_URL}/produtos`, ({ request }) => {
        const page = Number(
          new URL(request.url).searchParams.get("pagina") ?? 1,
        );
        pages.push(page);
        return HttpResponse.json({
          ...productPage(catalog.slice((page - 1) * 20, page * 20)),
          pagina: page,
          total: catalog.length,
        });
      }),
    );
    const { user } = setup();
    await user.type(
      await screen.findByRole("searchbox", { name: SEARCH_LABEL }),
      "P1999",
    );
    expect(
      await screen.findByRole("table", { name: "Produtos encontrados" }),
    ).toHaveTextContent("P1999");
    expect(pages).toHaveLength(50);
  });

  it("rejects a catalog over fifty product pages after the first page", async () => {
    const pages: number[] = [];
    server.use(
      http.get(`${API_URL}/produtos`, ({ request }) => {
        const page = Number(
          new URL(request.url).searchParams.get("pagina") ?? 1,
        );
        pages.push(page);
        return HttpResponse.json({
          ...productPage([cabo]),
          pagina: page,
          total: 1001,
        });
      }),
    );
    const { user } = setup();
    await user.type(
      await screen.findByRole("searchbox", { name: SEARCH_LABEL }),
      "cabo",
    );
    expect(
      await screen.findByRole("button", { name: "Tentar de novo" }),
    ).toBeInTheDocument();
    expect(pages).toEqual([1]);
  });

  it("searches after the pause and lists at most 8 products", async () => {
    const searches = serveProducts(
      Array.from({ length: 10 }, (_, i) => product(i)),
    );
    const { user } = setup();
    const field = await screen.findByRole("searchbox", { name: SEARCH_LABEL });

    expect(field).toHaveAttribute("placeholder", SEARCH_LABEL);
    expect(
      screen.getByRole("heading", { level: 2, name: "Adicionar produto" }),
    ).toBeInTheDocument();
    await user.type(field, "produto");

    const table = await screen.findByRole("table", {
      name: "Produtos encontrados",
    });
    expect(searches).toEqual([null]);
    expect(within(table).getAllByRole("row")).toHaveLength(9);
    for (const header of ["Código", "Produto", "Un", "Preço"]) {
      expect(
        within(table).getByRole("columnheader", { name: header }),
      ).toBeInTheDocument();
    }
    // Each row names its product, so the eight fields and buttons differ.
    const quantity = within(table).getByRole("spinbutton", {
      name: "Quantidade de Produto 0",
    });
    expect(quantity).toHaveAttribute("type", "number");
    expect(quantity).toHaveAttribute("min", "1");
    expect(quantity).toHaveAttribute("step", "1");
    expect(quantity).toHaveValue(1);
    expect(
      within(table).getByRole("button", { name: "Adicionar Produto 7" }),
    ).toBeInTheDocument();
    expect(within(table).getAllByRole("spinbutton")).toHaveLength(8);
    expect(
      screen.getByText(
        "Mostrando 8 de 10 produtos. Refine a busca para ver mais.",
      ),
    ).toBeInTheDocument();
  });

  it("does not ask to refine when every product found is shown", async () => {
    serveProducts(Array.from({ length: 8 }, (_, i) => product(i)));
    const { user } = setup();

    await user.type(
      await screen.findByRole("searchbox", { name: SEARCH_LABEL }),
      "produto",
    );

    await screen.findByRole("table", { name: "Produtos encontrados" });
    expect(screen.queryByText(/Refine a busca/)).not.toBeInTheDocument();
  });

  it("says when no active product is found", async () => {
    serveProducts([]);
    const { user } = setup();

    await user.type(
      await screen.findByRole("searchbox", { name: SEARCH_LABEL }),
      "xyz",
    );

    expect(
      await screen.findByText(
        "Nenhum produto ativo encontrado. Produtos inativos no ERP não aparecem.",
      ),
    ).toBeInTheDocument();
  });
});

describe("adding a product", () => {
  it("adds the product with its quantity and keeps the search until cleared", async () => {
    serveProducts([cabo, disjuntor]);
    const puts = servePut(order());
    const { user } = setup();

    await addProduct(user, "P9001", "2", "cabo");

    expect(
      within(itemsTable()).getByRole("spinbutton", {
        name: "Quantidade de Cabo flexível 2,5 mm² 100 m",
      }),
    ).toHaveValue(2);
    const field = screen.getByRole("searchbox", { name: SEARCH_LABEL });
    expect(field).toHaveValue("cabo");
    expect(resultsTable()).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Limpar busca" }));
    expect(field).toHaveValue("");
    await waitFor(() =>
      expect(
        screen.queryByRole("table", { name: "Produtos encontrados" }),
      ).not.toBeInTheDocument(),
    );
    expect(itemsTable()).toBeInTheDocument();
    await waitFor(() => {
      expect(puts).toEqual([[{ produtoId: cabo.id, quantidade: 2 }]]);
    });
  });

  it.each(["0", "1.5", ""])(
    "refuses the quantity %j typed in the search",
    async (quantity) => {
      serveProducts([cabo]);
      const puts = servePut(order());
      const { user } = setup();

      await addProduct(user, "P9001", quantity);

      expect(
        screen.getByText(
          "Quantidade precisa ser um número inteiro maior que zero.",
        ),
      ).toBeInTheDocument();
      expect(screen.getByText("Itens do pedido (0/50)")).toBeInTheDocument();
      expect(puts).toEqual([]);
    },
  );

  it("sums a repeated product and says the resulting quantity", async () => {
    serveProducts([cabo]);
    const base = order({ itens: [line(cabo, 2)] });
    const puts = servePut(base);
    const { user } = setup({ base });

    await addProduct(user, "P9001", "3");

    expect(
      screen.getByText("P9001 já estava no pedido: quantidade somada (5)."),
    ).toBeInTheDocument();
    expect(
      within(itemsTable()).getByRole("spinbutton", {
        name: "Quantidade de Cabo flexível 2,5 mm² 100 m",
      }),
    ).toHaveValue(5);
    expect(screen.getByRole("searchbox", { name: SEARCH_LABEL })).toHaveValue(
      "P9001",
    );
    expect(resultsTable()).toBeInTheDocument();
    await waitFor(() => {
      expect(puts.at(-1)).toEqual([{ produtoId: cabo.id, quantidade: 5 }]);
    });
  });

  // Re-rendering 50 rows is slow on a busy worker, so the terms are pasted
  // and the limit stays above the default for the coverage run.
  it(
    "refuses a 51st line but still sums into an existing one",
    { timeout: 15_000 },
    async () => {
      const fifty = Array.from({ length: 50 }, (_, i) => line(product(i), 1));
      serveProducts([product(60), product(0)]);
      const base = order({ itens: fifty });
      const puts = servePut(base);
      const { user } = setup({ base });

      await pasteProduct(user, "P1060", "1", "produto");

      expect(
        screen.getByText("Um pedido tem no máximo 50 itens (RN-06)."),
      ).toBeInTheDocument();
      expect(screen.getByText("Itens do pedido (50/50)")).toBeInTheDocument();

      await pasteProduct(user, "P1000", "2", "produto");

      expect(
        screen.getByText("P1000 já estava no pedido: quantidade somada (3)."),
      ).toBeInTheDocument();
      expect(screen.getByText("Itens do pedido (50/50)")).toBeInTheDocument();
      await waitFor(() => {
        expect(puts.at(-1)).toHaveLength(50);
      });
    },
  );
});

describe("order items", () => {
  it("says there are no items yet", async () => {
    setup();

    expect(
      await screen.findByText("Itens do pedido (0/50)"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Nenhum item ainda. Busque um produto acima."),
    ).toBeInTheDocument();
  });

  it("lists the items with the server's prices and subtotals", async () => {
    setup({ base: order({ itens: [line(cabo, 2), line(disjuntor, 10)] }) });

    const table = await screen.findByRole("table", { name: "Itens do pedido" });
    for (const header of [
      "Código",
      "Produto",
      "Un",
      "Preço de tabela",
      "Qtd",
      "Subtotal",
    ]) {
      expect(
        within(table).getByRole("columnheader", { name: header }),
      ).toBeInTheDocument();
    }
    expect(within(table).getByText(money(57_980))).toBeInTheDocument();
    expect(within(table).getByText(money(47_500))).toBeInTheDocument();
    expect(
      within(table).getAllByRole("button", { name: "Remover" }),
    ).toHaveLength(2);
    expect(screen.getByText("Itens do pedido (2/50)")).toBeInTheDocument();
  });

  it("changes a quantity by one with the − and + buttons of the phone card and saves it", async () => {
    const base = order({ itens: [line(cabo, 2)] });
    const puts = servePut(base);
    const { user } = setup({ base });
    // The buttons show only on the phone card; the desktop table keeps the
    // browser's own arrows.
    const card = await screen.findByRole("list", { name: "Itens do pedido" });
    const field = within(card).getByRole("spinbutton", {
      name: "Quantidade de Cabo flexível 2,5 mm² 100 m",
    });

    await user.click(
      within(card).getByRole("button", {
        name: "Aumentar quantidade de Cabo flexível 2,5 mm² 100 m",
      }),
    );
    expect(field).toHaveValue(3);
    await waitFor(() => {
      expect(puts.at(-1)).toEqual([{ produtoId: cabo.id, quantidade: 3 }]);
    });

    await user.click(
      within(card).getByRole("button", {
        name: "Diminuir quantidade de Cabo flexível 2,5 mm² 100 m",
      }),
    );
    expect(field).toHaveValue(2);
  });

  it("disables the − and + buttons of the phone card at 1 and at 9999", async () => {
    const base = order({ itens: [line(cabo, 1)] });
    servePut(base);
    const { user } = setup({ base });
    // The buttons show only on the phone card; the desktop table keeps the
    // browser's own arrows.
    const card = await screen.findByRole("list", { name: "Itens do pedido" });
    const decrease = within(card).getByRole("button", {
      name: "Diminuir quantidade de Cabo flexível 2,5 mm² 100 m",
    });
    const increase = within(card).getByRole("button", {
      name: "Aumentar quantidade de Cabo flexível 2,5 mm² 100 m",
    });
    expect(decrease).toBeDisabled();
    expect(increase).toBeEnabled();

    const field = within(card).getByRole("spinbutton", {
      name: "Quantidade de Cabo flexível 2,5 mm² 100 m",
    });
    await user.clear(field);
    await user.type(field, "9999");
    expect(increase).toBeDisabled();
    expect(decrease).toBeEnabled();
  });

  it("marks an invalid quantity, shows no subtotal, and does not save", async () => {
    const base = order({ itens: [line(cabo, 2)] });
    const puts = servePut(base);
    const { user } = setup({ base });
    const field = within(
      await screen.findByRole("table", { name: "Itens do pedido" }),
    ).getByRole("spinbutton", {
      name: "Quantidade de Cabo flexível 2,5 mm² 100 m",
    });

    await user.clear(field);
    await user.type(field, "0");

    expect(field).toHaveAttribute("aria-invalid", "true");
    expect(
      within(itemsTable()).getByText("Use número inteiro maior que zero"),
    ).toBeInTheDocument();
    expect(within(itemsTable()).getByText("—")).toBeInTheDocument();
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(puts).toEqual([]);
  });

  it("marks a quantity above 9999, disables sending, and does not save", async () => {
    const base = order({ itens: [line(cabo, 2)] });
    const puts = servePut(base);
    const { user } = setup({ base });
    const field = within(
      await screen.findByRole("table", { name: "Itens do pedido" }),
    ).getByRole("spinbutton", {
      name: "Quantidade de Cabo flexível 2,5 mm² 100 m",
    });

    await user.clear(field);
    await user.type(field, "10000");

    expect(field).toHaveAttribute("aria-invalid", "true");
    expect(
      within(itemsTable()).getByText("A quantidade máxima por item é 9999."),
    ).toBeInTheDocument();
    expect(within(itemsTable()).getByText("—")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Enviar ao ERP" }),
    ).toBeDisabled();
    expect(
      screen.getByText("Corrija as quantidades marcadas para enviar."),
    ).toBeInTheDocument();
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(puts).toEqual([]);
  });

  it("accepts 9999 as a line quantity", async () => {
    const base = order({ itens: [line(cabo, 2)] });
    const puts = servePut(base);
    const { user } = setup({ base });
    const field = within(
      await screen.findByRole("table", { name: "Itens do pedido" }),
    ).getByRole("spinbutton", {
      name: "Quantidade de Cabo flexível 2,5 mm² 100 m",
    });

    await user.clear(field);
    await user.type(field, "9999");

    expect(field).not.toHaveAttribute("aria-invalid");
    await waitFor(() => {
      expect(puts).toEqual([[{ produtoId: cabo.id, quantidade: 9999 }]]);
    });
  });

  it("removes a line", async () => {
    const base = order({ itens: [line(cabo, 2), line(disjuntor, 10)] });
    const puts = servePut(base);
    const { user } = setup({ base });

    await user.click(
      within(
        await screen.findByRole("table", { name: "Itens do pedido" }),
      ).getAllByRole("button", { name: "Remover" })[0],
    );

    expect(screen.getByText("Itens do pedido (1/50)")).toBeInTheDocument();
    await waitFor(() => {
      expect(puts).toEqual([[{ produtoId: disjuntor.id, quantidade: 10 }]]);
    });
  });
});

describe("automatic saving", () => {
  it("saves the whole list once and shows the server's total", async () => {
    serveProducts([cabo]);
    const puts = servePut(order());
    const { user } = setup();

    await addProduct(user, "P9001", "2");

    const box = screen.getByRole("region", { name: "Resumo do pedido" });
    await waitFor(() => {
      expect(within(box).getByText(money(57_980))).toBeInTheDocument();
    });
    expect(puts).toHaveLength(1);
    expect(
      screen.getByText("Rascunho #12 salvo automaticamente às 14:08"),
    ).toBeInTheDocument();
  });

  it("sends one PUT per change and none after the answer while the person does nothing", async () => {
    const base = order({ itens: [line(cabo, 2)] });
    const puts = servePut(base);
    const { user } = setup({ base });
    const field = within(
      await screen.findByRole("table", { name: "Itens do pedido" }),
    ).getByRole("spinbutton", {
      name: "Quantidade de Cabo flexível 2,5 mm² 100 m",
    });

    await user.clear(field);
    await user.type(field, "3");

    const box = screen.getByRole("region", { name: "Resumo do pedido" });
    await waitFor(() => {
      expect(within(box).getByText(money(86_970))).toBeInTheDocument();
    });
    // Twenty save delays with no input: a save that re-arms itself would
    // send again here.
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(puts).toEqual([[{ produtoId: cabo.id, quantidade: 3 }]]);
  });

  it("sends one save at a time and then only the latest change", async () => {
    const base = order({ itens: [line(cabo, 2)] });
    const answers: (() => void)[] = [];
    const puts: OrderItemLine[][] = [];
    server.use(
      http.put(`${API_URL}/pedidos/${ORDER_ID}/itens`, async ({ request }) => {
        const { itens } = (await request.json()) as { itens: OrderItemLine[] };
        puts.push(itens);
        await new Promise<void>((resolve) => {
          answers.push(resolve);
        });
        return HttpResponse.json(
          savedOrder(
            base,
            itens.map((item) => line(cabo, item.quantidade)),
          ),
        );
      }),
    );
    const { user } = setup({ base });
    const field = within(
      await screen.findByRole("table", { name: "Itens do pedido" }),
    ).getByRole("spinbutton", {
      name: "Quantidade de Cabo flexível 2,5 mm² 100 m",
    });

    await user.clear(field);
    await user.type(field, "3");
    await waitFor(() => {
      expect(puts).toHaveLength(1);
    });
    await user.clear(field);
    await user.type(field, "4");
    await new Promise((resolve) => setTimeout(resolve, 50));
    await user.clear(field);
    await user.type(field, "5");
    await new Promise((resolve) => setTimeout(resolve, 50));

    // The first save is still waiting for its answer: nothing else is sent.
    expect(puts).toHaveLength(1);
    answers[0]?.();
    await waitFor(() => {
      expect(puts).toHaveLength(2);
    });
    expect(puts[1]).toEqual([{ produtoId: cabo.id, quantidade: 5 }]);
    answers[1]?.();
    const box = screen.getByRole("region", { name: "Resumo do pedido" });
    await waitFor(() => {
      expect(within(box).getByText(money(144_950))).toBeInTheDocument();
    });
  });

  it("shows the status the server returns for an order blocked by credit", async () => {
    const base = order({
      status: "BLOQUEADO_POR_CREDITO",
      itens: [line(cabo, 2)],
    });
    servePut(base);
    const { user } = setup({ base });

    expect(await screen.findByTestId("order-status")).toHaveTextContent(
      "Bloqueado por crédito",
    );
    const field = within(itemsTable()).getByRole("spinbutton", {
      name: "Quantidade de Cabo flexível 2,5 mm² 100 m",
    });
    await user.clear(field);
    await user.type(field, "3");

    await waitFor(() => {
      expect(screen.getByTestId("order-status")).toHaveTextContent("Rascunho");
    });
  });
});

describe("errors when saving", () => {
  it.each([
    [
      "PRODUTO_INATIVO",
      disjuntor.id,
      "P9002 está inativo no ERP. Remova o item para salvar.",
    ],
    [
      "PRODUTO_NAO_ENCONTRADO",
      disjuntor.id,
      "P9002 não existe mais no catálogo. Remova o item para salvar.",
    ],
    [
      "VALOR_ACIMA_DO_PERMITIDO",
      undefined,
      "O total passou do valor máximo de um pedido. Reduza as quantidades.",
    ],
  ])("explains %s", async (codigo, produtoId, text) => {
    const base = order({ itens: [line(cabo, 2), line(disjuntor, 1)] });
    servePut(base, () =>
      HttpResponse.json(problem(422, codigo, produtoId), { status: 422 }),
    );
    const { user } = setup({ base });
    const field = within(
      await screen.findByRole("table", { name: "Itens do pedido" }),
    ).getByRole("spinbutton", {
      name: "Quantidade de Cabo flexível 2,5 mm² 100 m",
    });

    await user.clear(field);
    await user.type(field, "4");

    expect(await screen.findByText(text)).toBeInTheDocument();
    expect(field).toHaveValue(4);
  });

  it("explains an order that no longer accepts changes", async () => {
    const base = order({ itens: [line(cabo, 2)] });
    servePut(base, () =>
      HttpResponse.json(problem(409, "STATUS_NAO_EDITAVEL"), { status: 409 }),
    );
    const { user } = setup({ base });
    const field = within(
      await screen.findByRole("table", { name: "Itens do pedido" }),
    ).getByRole("spinbutton", {
      name: "Quantidade de Cabo flexível 2,5 mm² 100 m",
    });

    await user.clear(field);
    await user.type(field, "4");

    expect(
      await screen.findByText("Este pedido não pode mais ser alterado."),
    ).toBeInTheDocument();
  });

  it("offers to try again after a network failure", async () => {
    const base = order({ itens: [line(cabo, 2)] });
    let failed = false;
    const puts = servePut(base, () => {
      if (failed) return undefined;
      failed = true;
      return HttpResponse.error();
    });
    const { user } = setup({ base });
    const field = within(
      await screen.findByRole("table", { name: "Itens do pedido" }),
    ).getByRole("spinbutton", {
      name: "Quantidade de Cabo flexível 2,5 mm² 100 m",
    });

    await user.clear(field);
    await user.type(field, "4");
    expect(
      await screen.findByText(
        "Não foi possível salvar o rascunho. Tente de novo.",
      ),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Tentar de novo" }));

    await waitFor(() => {
      expect(
        screen.queryByText(
          "Não foi possível salvar o rascunho. Tente de novo.",
        ),
      ).not.toBeInTheDocument();
    });
    expect(puts.at(-1)).toEqual([{ produtoId: cabo.id, quantidade: 4 }]);
  });
});

describe("client and credit box", () => {
  it("shows the client and the server's values", async () => {
    setup({ base: order({ itens: [line(cabo, 2)] }) });

    const box = await screen.findByRole("region", { name: "Resumo do pedido" });
    expect(within(box).getByText("Cliente")).toBeInTheDocument();
    expect(
      within(box).getByText("Construtora Exemplo Ltda"),
    ).toBeInTheDocument();
    expect(within(box).getByText("C9001")).toBeInTheDocument();
    expect(within(box).getByText("Limite disponível")).toBeInTheDocument();
    expect(within(box).getByText(money(1_200_000))).toBeInTheDocument();
    expect(within(box).getByText("Total do pedido")).toBeInTheDocument();
    expect(within(box).getByText(money(57_980))).toBeInTheDocument();
    expect(
      within(box).getByText("Disponível após o pedido"),
    ).toBeInTheDocument();
    expect(within(box).getByText(money(1_142_020))).toBeInTheDocument();
    expect(
      within(box).getByText("Total e limite recalculados a cada mudança"),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Acima do limite disponível: o envio será barrado."),
    ).not.toBeInTheDocument();
  });

  it("shows the orders sent and not billed yet, already deducted (BACK-07)", async () => {
    setup({
      base: order({
        itens: [line(cabo, 2)],
        pedidosNaoFaturadosCentavos: 150_000,
      }),
    });

    const box = await screen.findByRole("region", { name: "Resumo do pedido" });
    const term = within(box).getByText("Pedidos enviados não faturados");
    expect(term.closest("dt")).toHaveTextContent(
      "− Pedidos enviados não faturados",
    );
    expect(term.closest("dt")?.nextElementSibling).toHaveTextContent(
      money(150_000),
    );
    // The available limit is the API's, with the unbilled orders deducted.
    expect(within(box).getByText(money(1_200_000))).toBeInTheDocument();
  });

  it("warns above the limit and keeps the send button enabled", async () => {
    setup({
      base: order({
        itens: [line(cabo, 2)],
        limiteDisponivelCentavos: 7_980,
        disponivelAposPedidoCentavos: -50_000,
      }),
    });

    const box = await screen.findByRole("region", { name: "Resumo do pedido" });
    const after = within(box).getByText(money(-50_000));
    expect(after).toHaveClass("font-bold", "text-danger");
    expect(
      within(box).getByText(
        "Acima do limite disponível: o envio será barrado.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Enviar ao ERP" })).toBeEnabled();
  });
});

describe("order actions", () => {
  it("disables sending without items and says why", async () => {
    setup();

    expect(
      await screen.findByRole("button", { name: "Enviar ao ERP" }),
    ).toBeDisabled();
    expect(
      screen.getByText("Adicione pelo menos um item para enviar."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Enviar" })).toBeDisabled();
  });

  it("disables sending with an invalid quantity and says why", async () => {
    const base = order({ itens: [line(cabo, 2)] });
    servePut(base);
    const { user } = setup({ base });
    const field = within(
      await screen.findByRole("table", { name: "Itens do pedido" }),
    ).getByRole("spinbutton", {
      name: "Quantidade de Cabo flexível 2,5 mm² 100 m",
    });

    await user.clear(field);
    await user.type(field, "1.5");

    expect(
      screen.getByRole("button", { name: "Enviar ao ERP" }),
    ).toBeDisabled();
    expect(
      screen.getByText("Corrija as quantidades marcadas para enviar."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Enviar" })).toBeDisabled();
  });

  it("sends the saved order to the ERP once", async () => {
    const base = order({ itens: [line(cabo, 2)] });
    const bodies: unknown[] = [];
    server.use(
      http.post(
        `${API_URL}/pedidos/${ORDER_ID}/enviar`,
        async ({ request }) => {
          bodies.push(await request.json());
          return HttpResponse.json({
            ...base,
            status: "ENVIADO_AO_ERP",
            numeroErp: "P-1001",
          });
        },
      ),
    );
    const { user, router } = setup({ base });

    await user.click(
      await screen.findByRole("button", { name: "Enviar ao ERP" }),
    );

    await waitFor(() => {
      expect(router.state.location.pathname).toBe(`/pedidos/${ORDER_ID}`);
    });
    expect(bodies).toEqual([{ totalConfirmadoCentavos: base.totalCentavos }]);
  });

  it("saves pending changes and goes to the salesperson's orders", async () => {
    const base = order({ itens: [line(cabo, 2)] });
    const puts = servePut(base);
    const { user, router } = setup({ base });
    const field = within(
      await screen.findByRole("table", { name: "Itens do pedido" }),
    ).getByRole("spinbutton", {
      name: "Quantidade de Cabo flexível 2,5 mm² 100 m",
    });

    await user.clear(field);
    await user.type(field, "7");
    await user.click(
      screen.getByRole("button", { name: "Salvar rascunho e sair" }),
    );

    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/pedidos");
    });
    expect(puts.at(-1)).toEqual([{ produtoId: cabo.id, quantidade: 7 }]);
  });

  it("does not leave with an invalid quantity: says why and focuses the line", async () => {
    // The review of PR #20: a product added and, before the save, another
    // line emptied. Leaving then would drop the added product unsaved.
    serveProducts([cabo]);
    const base = order({ itens: [line(disjuntor, 1)] });
    const puts = servePut(base);
    const { user, router } = setup({ base, saveDelayMs: 10_000 });

    await addProduct(user, "P9001", "2");
    const disjuntorField = within(itemsTable()).getByRole("spinbutton", {
      name: "Quantidade de Disjuntor bipolar 32 A",
    });
    await user.clear(disjuntorField);
    await user.click(
      screen.getByRole("button", { name: "Salvar rascunho e sair" }),
    );

    expect(
      await screen.findByText("Corrija as quantidades marcadas antes de sair."),
    ).toBeInTheDocument();
    expect(disjuntorField).toHaveFocus();
    expect(router.state.location.pathname).toBe("/pedidos/editar");
    expect(puts).toEqual([]);

    await user.type(disjuntorField, "3");
    expect(
      screen.queryByText("Corrija as quantidades marcadas antes de sair."),
    ).not.toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: "Salvar rascunho e sair" }),
    );

    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/pedidos");
    });
    expect(puts).toEqual([
      [
        { produtoId: disjuntor.id, quantidade: 3 },
        { produtoId: cabo.id, quantidade: 2 },
      ],
    ]);
  });

  it("saves a pending change before leaving and leaves only after the answer", async () => {
    const base = order({ itens: [line(cabo, 2)] });
    let answer: (() => void) | undefined;
    const puts: OrderItemLine[][] = [];
    server.use(
      http.put(`${API_URL}/pedidos/${ORDER_ID}/itens`, async ({ request }) => {
        const { itens } = (await request.json()) as { itens: OrderItemLine[] };
        puts.push(itens);
        await new Promise<void>((resolve) => {
          answer = resolve;
        });
        return HttpResponse.json(savedOrder(base, [line(cabo, 7)]));
      }),
    );
    const { user, router } = setup({ base, saveDelayMs: 10_000 });
    const field = within(
      await screen.findByRole("table", { name: "Itens do pedido" }),
    ).getByRole("spinbutton", {
      name: "Quantidade de Cabo flexível 2,5 mm² 100 m",
    });

    await user.clear(field);
    await user.type(field, "7");
    await user.click(
      screen.getByRole("button", { name: "Salvar rascunho e sair" }),
    );

    await waitFor(() => {
      expect(puts).toEqual([[{ produtoId: cabo.id, quantidade: 7 }]]);
    });
    expect(router.state.location.pathname).toBe("/pedidos/editar");
    answer?.();
    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/pedidos");
    });
  });

  it("stays and shows the error when the save before leaving fails", async () => {
    const base = order({ itens: [line(cabo, 2)] });
    servePut(base, () => HttpResponse.error());
    const { user, router } = setup({ base, saveDelayMs: 10_000 });
    const field = within(
      await screen.findByRole("table", { name: "Itens do pedido" }),
    ).getByRole("spinbutton", {
      name: "Quantidade de Cabo flexível 2,5 mm² 100 m",
    });

    await user.clear(field);
    await user.type(field, "7");
    await user.click(
      screen.getByRole("button", { name: "Salvar rascunho e sair" }),
    );

    expect(
      await screen.findByText(
        "Não foi possível salvar o rascunho. Tente de novo.",
      ),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/pedidos/editar");
  });

  it("disables sending while a change waits to be saved", async () => {
    const base = order({ itens: [line(cabo, 2)] });
    servePut(base);
    const { user } = setup({ base, saveDelayMs: 10_000 });
    const field = within(
      await screen.findByRole("table", { name: "Itens do pedido" }),
    ).getByRole("spinbutton", {
      name: "Quantidade de Cabo flexível 2,5 mm² 100 m",
    });

    await user.clear(field);
    await user.type(field, "3");

    expect(
      screen.getByRole("button", { name: "Enviar ao ERP" }),
    ).toBeDisabled();
    expect(
      screen.getByText("Aguarde o rascunho ser salvo para enviar."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Enviar" })).toBeDisabled();
  });

  it("disables sending after a failed save until it is saved", async () => {
    const base = order({ itens: [line(cabo, 2)] });
    let failed = false;
    servePut(base, () => {
      if (failed) return undefined;
      failed = true;
      return HttpResponse.error();
    });
    const { user } = setup({ base });
    const field = within(
      await screen.findByRole("table", { name: "Itens do pedido" }),
    ).getByRole("spinbutton", {
      name: "Quantidade de Cabo flexível 2,5 mm² 100 m",
    });

    await user.clear(field);
    await user.type(field, "4");
    await screen.findByText(
      "Não foi possível salvar o rascunho. Tente de novo.",
    );

    expect(
      screen.getByRole("button", { name: "Enviar ao ERP" }),
    ).toBeDisabled();
    expect(
      screen.getByText("O rascunho não foi salvo. Resolva o erro para enviar."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Enviar" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Tentar de novo" }));

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Enviar ao ERP" }),
      ).toBeEnabled();
    });
  });
});

describe("phone bar", () => {
  it("shows the total, the available limit, and the send button", async () => {
    setup({ base: order({ itens: [line(cabo, 2)] }) });

    const bar = await screen.findByRole("region", {
      name: "Total e envio",
    });
    expect(within(bar).getByText(`Total ${money(57_980)}`)).toBeInTheDocument();
    expect(
      within(bar).getByText(`Disponível ${money(1_200_000)}`),
    ).toBeInTheDocument();
    expect(within(bar).getByRole("button", { name: "Enviar" })).toBeEnabled();
  });
});

describe("OrderEditor: expired contract", () => {
  const reason = "O pedido não pode ser enviado até a renovação do contrato.";
  const draft = withExpiredContract({ itens: [line(cabo, 2)] });

  it("warns, disables both send buttons, and shows why", async () => {
    setup({ base: draft });

    expect(await screen.findByText(CONTRACT_WARNING)).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Enviar ao ERP" }),
    ).toBeDisabled();
    expect(screen.getByText(reason)).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Salvar rascunho e sair" }),
    ).toBeEnabled();

    const bar = within(screen.getByRole("region", { name: "Total e envio" }));
    const send = bar.getByRole("button", { name: "Enviar" });
    expect(send).toBeDisabled();
    expect(bar.getByText("Contrato vencido: envio bloqueado.")).toBeVisible();
    expect(send).toHaveAccessibleDescription(
      "Contrato vencido: envio bloqueado.",
    );
  });

  it("still saves a quantity change", async () => {
    const bodies = servePut(draft);
    const { user } = setup({ base: draft });

    const [quantity] = await screen.findAllByLabelText(
      `Quantidade de ${cabo.descricao}`,
    );
    await user.clear(quantity!);
    await user.type(quantity!, "3");

    await waitFor(() => {
      expect(bodies.at(-1)).toEqual([{ produtoId: cabo.id, quantidade: 3 }]);
    });
  });

  it("gives the contract reason before the empty order one", async () => {
    setup({ base: withExpiredContract() });

    expect(await screen.findByText(reason)).toBeVisible();
    expect(
      screen.queryByText("Adicione pelo menos um item para enviar."),
    ).not.toBeInTheDocument();
  });

  it("lets a client without an expired contract send", async () => {
    setup({ base: order({ itens: [line(cabo, 2)] }) });

    expect(
      await screen.findByRole("button", { name: "Enviar ao ERP" }),
    ).toBeEnabled();
    expect(screen.queryByText(/Contrato/)).not.toBeInTheDocument();
  });

  it("keeps Tentar de novo enabled after a send error", async () => {
    setup({
      base: withExpiredContract({
        itens: [line(cabo, 2)],
        status: "ERRO_DE_ENVIO",
      }),
    });

    expect(await screen.findByText(CONTRACT_WARNING)).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Tentar de novo" }),
    ).toBeEnabled();
    expect(
      screen.getByText("Use “Tentar de novo” para reenviar o pedido."),
    ).toBeVisible();
    expect(
      screen.queryByText("Contrato vencido: envio bloqueado."),
    ).not.toBeInTheDocument();
  });
});
