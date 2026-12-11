import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page, Route } from "@playwright/test";

// FRONT-06: the order list, the order page, and the client's orders in the
// profile in a real browser, at desktop and phone widths. The API is
// simulated in the page with the shapes of the BACK-10 contract (GET
// /pedidos, PR #41 of backend-pta-squad-safira, commit e244b39, with
// `clienteId`), of BACK-06 for the order, and of BACK-05 for the profile.

const API = "http://localhost:3001";

const SESSION = {
  id: "3f1c2a4e-8b7d-4c6a-9e2f-1a2b3c4d5e6f",
  nome: "Patrícia Lins",
  papel: "VENDEDOR",
};

const CLIENTE_ID = "0f8b3c2a-1d4e-4f5a-8b9c-0d1e2f3a4b5c";
const ORDER_ID = "5c3d2e1f-0a9b-4c8d-8e7f-6a5b4c3d0012";

const cliente = {
  id: CLIENTE_ID,
  codigoErp: "C9001",
  razaoSocial: "Construtora Exemplo Ltda",
};

const vendedor = { codigoVendedor: "V01", nome: "Patrícia Lins" };
const otherSeller = { codigoVendedor: "V02", nome: "Tatiana Dias" };

const sent = {
  id: ORDER_ID,
  numero: 12,
  cliente,
  vendedor,
  criadoEm: "2026-12-02T17:10:00.000Z",
  status: "ENVIADO_AO_ERP",
  numeroErp: "P-1001",
  totalCentavos: 57_980,
  criadoPor: { id: SESSION.id, nome: SESSION.nome },
};

const failed = {
  ...sent,
  id: "5c3d2e1f-0a9b-4c8d-8e7f-6a5b4c3d0015",
  numero: 15,
  criadoEm: "2026-12-03T13:00:00.000Z",
  status: "ERRO_DE_ENVIO",
  numeroErp: null,
};

const order = {
  ...sent,
  cliente: { ...cliente, status: "ATIVO", contratoVencidoEm: null },
  criadoPor: { id: SESSION.id, nome: SESSION.nome },
  itens: [
    {
      produtoId: "7b2e4d3f-9c8e-4f6a-8b1c-2d3e4f5a0001",
      codigoErp: "P9001",
      descricao: "Cabo flexível 2,5 mm² 100 m",
      unidade: "rolo",
      quantidade: 2,
      precoUnitarioCentavos: 28_990,
      subtotalCentavos: 57_980,
    },
  ],
  credito: {
    limiteCreditoCentavos: 2_000_000,
    emAbertoCentavos: 500_000,
    vencidoCentavos: 300_000,
    pedidosNaoFaturadosCentavos: 0,
    limiteDisponivelCentavos: 1_200_000,
  },
  disponivelAposPedidoCentavos: 1_142_020,
  // Newest first, as the API lists them: sent on 02/12/2026 14:11 in Recife.
  historico: [
    {
      de: "ENVIANDO",
      para: "ENVIADO_AO_ERP",
      usuario: { id: SESSION.id, nome: SESSION.nome },
      motivo: "Nº ERP P-1001",
      em: "2026-12-02T17:11:00.000Z",
    },
    {
      de: "RASCUNHO",
      para: "ENVIANDO",
      usuario: { id: SESSION.id, nome: SESSION.nome },
      motivo: null,
      em: "2026-12-02T17:10:00.000Z",
    },
    {
      de: null,
      para: "RASCUNHO",
      usuario: { id: SESSION.id, nome: SESSION.nome },
      motivo: null,
      em: "2026-12-02T17:00:00.000Z",
    },
  ],
  atualizadoEm: "2026-12-02T17:11:00.000Z",
};

// The profile of C9001 (BACK-05), with the last order day BACK-10 fills at
// midnight UTC.
const profile = {
  ...cliente,
  cnpj: "11222333000181",
  cidade: "Recife",
  uf: "PE",
  segmento: "Construtora",
  contratoVencidoEm: null,
  status: "ATIVO",
  codigoVendedor: "V01",
  vendedorNome: "Patrícia Lins",
  credito: order.credito,
  titulosVencidos: [],
  ultimoPedidoEm: "2026-11-20T00:00:00.000Z",
  risco: null,
  ultimaSincronizacao: {
    clientesEm: "2026-12-03T11:00:00.000Z",
    titulosEm: null,
  },
};

// Answers the API and keeps the query of every GET /pedidos.
async function simulateApi(
  page: Page,
  role: "VENDEDOR" | "GERENTE" | "FINANCEIRO" = "VENDEDOR",
) {
  const listQueries: Record<string, string>[] = [];

  await page.route(`${API}/**`, async (route: Route) => {
    const request = route.request();
    const url = new URL(request.url());
    const headers = {
      "Access-Control-Allow-Origin": request.headers()["origin"] ?? "*",
      "Access-Control-Allow-Credentials": "true",
      "Access-Control-Allow-Methods": "GET, POST, PUT, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Accept",
    };

    if (request.method() === "OPTIONS") {
      await route.fulfill({ status: 204, headers });
      return;
    }
    if (url.pathname === "/auth/me") {
      await route.fulfill({
        status: 200,
        headers,
        json: { ...SESSION, papel: role },
      });
      return;
    }
    if (url.pathname === "/sync/status") {
      await route.fulfill({
        status: 200,
        headers,
        json: {
          ultimaSincronizacaoOk: "2026-12-03T11:00:00.000Z",
          ultimoResultado: "SUCESSO",
        },
      });
      return;
    }
    if (url.pathname === "/pedidos/vendedores") {
      await route.fulfill(
        role === "VENDEDOR"
          ? { status: 403, headers }
          : { status: 200, headers, json: [vendedor, otherSeller] },
      );
      return;
    }
    if (url.pathname === "/pedidos") {
      const query = Object.fromEntries(url.searchParams);
      listQueries.push(query);
      if (role === "VENDEDOR" && query.vendedor !== undefined) {
        await route.fulfill({ status: 403, headers });
        return;
      }
      const failedOrder =
        role === "VENDEDOR" ? failed : { ...failed, vendedor: otherSeller };
      const itens = [failedOrder, sent].filter(
        (item) =>
          (query.status === undefined || item.status === query.status) &&
          (query.vendedor === undefined ||
            item.vendedor.codigoVendedor === query.vendedor),
      );
      await route.fulfill({
        status: 200,
        headers,
        json: { itens, total: itens.length, pagina: 1, tamanhoPagina: 25 },
      });
      return;
    }
    if (url.pathname === `/clientes/${CLIENTE_ID}`) {
      await route.fulfill({ status: 200, headers, json: profile });
      return;
    }
    if (url.pathname === `/pedidos/${failed.id}`) {
      await route.fulfill({
        status: 200,
        headers,
        json: {
          ...order,
          ...failed,
          cliente: order.cliente,
          vendedor: otherSeller,
          historico: [],
        },
      });
      return;
    }
    if (url.pathname === `/pedidos/${ORDER_ID}`) {
      await route.fulfill({ status: 200, headers, json: order });
      return;
    }

    await route.fulfill({
      status: 404,
      headers,
      json: { title: "Not Found", status: 404, detail: "Not found." },
    });
  });

  return listQueries;
}

async function expectNoAccessibilityViolations(page: Page) {
  const accessibility = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();

  expect(accessibility.violations).toEqual([]);
}

async function expectNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );

  expect(overflow).toBeLessThanOrEqual(0);
}

const VIEWPORTS = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "phone", width: 390, height: 844 },
] as const;

for (const viewport of VIEWPORTS) {
  test.describe(`order list, ${viewport.name}`, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } });

    // The visible list: the table on the desktop, the cards on the phone.
    function list(page: Page) {
      return viewport.name === "phone"
        ? page.getByRole("list", { name: "Pedidos", exact: true })
        : page.getByRole("table");
    }

    test("lists the orders, most recent first, with status and ERP number", async ({
      page,
    }) => {
      await simulateApi(page);
      await page.goto("/pedidos");

      await expect(
        page.getByRole("heading", { level: 1, name: "Meus pedidos" }),
      ).toBeVisible();
      const links = list(page).getByRole("link");
      await expect(links).toHaveText(["#15", "#12"]);
      await expect(list(page).getByText("P-1001")).toBeVisible();
      await expect(list(page).getByText("—")).toBeVisible();
      await expectNoHorizontalScroll(page);
      await expectNoAccessibilityViolations(page);
    });

    test("ignores a seller filter in a shared address", async ({ page }) => {
      const listQueries = await simulateApi(page);
      const sellerRequests: string[] = [];
      page.on("request", (request) => {
        if (request.url() === `${API}/pedidos/vendedores`) {
          sellerRequests.push(request.url());
        }
      });

      await page.goto("/pedidos?vendedor=V02");

      await expect(list(page).getByRole("link")).toHaveText(["#15", "#12"]);
      await expect(
        page.getByRole("combobox", { name: "Filtrar por vendedor" }),
      ).toHaveCount(0);
      expect(listQueries).toEqual([{}]);
      expect(sellerRequests).toEqual([]);
    });

    test("filters by status and opens an order from its row", async ({
      page,
    }) => {
      const listQueries = await simulateApi(page);
      await page.goto("/pedidos");

      await page
        .getByRole("combobox", { name: "Filtrar por status" })
        .selectOption({ label: "Enviado ao ERP" });

      await expect(list(page).getByRole("link")).toHaveText(["#12"]);
      expect(listQueries.at(-1)).toEqual({ status: "ENVIADO_AO_ERP" });
      await expect(page).toHaveURL(/\/pedidos\?status=ENVIADO_AO_ERP$/);

      // Anywhere in the row opens the order, not only its number: the
      // number's link covers the row, so a click on the client's name lands
      // on it. `force` clicks that spot even though the link is on top.
      await list(page)
        .getByText("Construtora Exemplo Ltda")
        .click({ force: true });

      await expect(page).toHaveURL(new RegExp(`/pedidos/${ORDER_ID}$`));
      await expect(
        page.getByRole("heading", { level: 1, name: "Pedido #12" }),
      ).toBeVisible();
    });
  });
}

for (const viewport of VIEWPORTS) {
  test.describe(`order page and client orders, ${viewport.name}`, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } });

    test("shows the order with its ERP number, items, and history, and goes back to the filtered list", async ({
      page,
    }) => {
      await simulateApi(page);
      await page.goto("/pedidos?status=ENVIADO_AO_ERP");

      await page
        .getByRole("link", { name: "#12" })
        .filter({ visible: true })
        .click();

      await expect(
        page.getByRole("heading", { level: 1, name: "Pedido #12" }),
      ).toBeVisible();
      await expect(page.getByText("Nº no ERP: P-1001")).toBeVisible();
      await expect(page.getByTestId("order-line")).toHaveText(
        "Construtora Exemplo Ltda · Patrícia Lins · Montado no portal",
      );
      await expect(
        page.getByText("Cabo flexível 2,5 mm² 100 m").filter({ visible: true }),
      ).toBeVisible();
      const history = page
        .getByRole("list", { name: "Histórico de status" })
        .getByRole("listitem");
      await expect(history).toHaveCount(3);
      await expect(history.first()).toContainText(
        "02/12/2026 14:11 · Patrícia Lins",
      );
      await expectNoHorizontalScroll(page);
      await expectNoAccessibilityViolations(page);

      await page.getByRole("link", { name: "Voltar" }).click();

      await expect(page).toHaveURL(/\/pedidos\?status=ENVIADO_AO_ERP$/);
    });

    test("shows the client's orders and the day of the last one in the profile", async ({
      page,
    }) => {
      await simulateApi(page);
      await page.goto(`/clientes/${CLIENTE_ID}`);

      const block = page.getByRole("region", {
        name: "Pedidos deste cliente no portal",
      });
      await expect(block.getByRole("link")).toHaveText(["#15", "#12"]);
      await expect(
        block.getByText("Última compra em 20/11/2026"),
      ).toBeVisible();
      await expectNoHorizontalScroll(page);
      await expectNoAccessibilityViolations(page);

      await block.getByRole("link", { name: "#12" }).click();

      await expect(
        page.getByRole("heading", { level: 1, name: "Pedido #12" }),
      ).toBeVisible();
    });
  });
}

test.describe("seller options on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("can retry unavailable options by keyboard with a mobile touch target", async ({
    page,
  }) => {
    await simulateApi(page, "GERENTE");
    const reload = Promise.withResolvers<void>();
    let retryRequested = false;
    await page.route(`${API}/pedidos/vendedores`, async (route) => {
      if (!retryRequested) {
        await route.abort("failed");
        return;
      }

      await reload.promise;
      await route.fallback();
    });
    await page.goto("/pedidos");

    const retry = page.getByRole("button", { name: "Recarregar vendedores" });
    await expect(retry).toBeVisible();
    expect(
      await retry.evaluate((button) => button.getBoundingClientRect().height),
    ).toBeGreaterThanOrEqual(40);
    await expectNoHorizontalScroll(page);
    await expectNoAccessibilityViolations(page);

    const filter = page.getByRole("combobox", {
      name: "Filtrar por vendedor",
    });
    await retry.focus();
    retryRequested = true;
    await page.keyboard.press("Enter");
    try {
      await expect(page.getByText("Carregando vendedores…")).toBeVisible();
      await expect(filter).toBeFocused();
    } finally {
      reload.resolve();
    }

    await expect(
      filter.getByRole("option", { name: vendedor.nome }),
    ).toBeAttached();
    await expect(filter).toBeFocused();
  });
});

for (const viewport of VIEWPORTS) {
  for (const colorScheme of ["light", "dark"] as const) {
    test.describe(`portfolio orders, ${viewport.name}, ${colorScheme}`, () => {
      test.use({
        viewport: { width: viewport.width, height: viewport.height },
        colorScheme,
      });

      for (const role of ["GERENTE", "FINANCEIRO"] as const) {
        test(`filters by seller and preserves the list on return for ${role}`, async ({
          page,
        }) => {
          const listQueries = await simulateApi(page, role);
          await page.goto("/pedidos");

          await expect(
            page.getByRole("heading", { level: 1, name: "Pedidos" }),
          ).toBeVisible();
          const list =
            viewport.name === "phone"
              ? page.getByRole("list", { name: "Pedidos", exact: true })
              : page.getByRole("table");
          const filter = page.getByRole("combobox", {
            name: "Filtrar por vendedor",
          });
          await expect(
            filter.getByRole("option", { name: "Todos os vendedores" }),
          ).toBeAttached();
          await expect(
            filter.getByRole("option", { name: otherSeller.nome }),
          ).toBeAttached();
          await expect(list.getByRole("link")).toHaveText(["#15", "#12"]);
          await filter.selectOption(vendedor.codigoVendedor);
          await expect(list.getByRole("link")).toHaveText(["#12"]);
          expect(listQueries.at(-1)).toEqual({ vendedor: "V01" });

          await filter.selectOption(otherSeller.codigoVendedor);
          await page
            .getByRole("combobox", { name: "Filtrar por status" })
            .selectOption("ERRO_DE_ENVIO");

          await expect
            .poll(() => listQueries.at(-1))
            .toEqual({
              status: "ERRO_DE_ENVIO",
              vendedor: "V02",
            });
          await expect(list.getByText(otherSeller.nome)).toBeVisible();
          await expect(list.getByRole("link")).toHaveText(["#15"]);
          await expectNoHorizontalScroll(page);
          await expectNoAccessibilityViolations(page);

          await list.getByRole("link", { name: "#15" }).click();
          await expect(
            page.getByRole("heading", { level: 1, name: "Pedido #15" }),
          ).toBeVisible();
          if (role === "FINANCEIRO") {
            await expect(
              page.getByRole("button", { name: "Tentar de novo" }),
            ).toHaveCount(0);
            await expectNoAccessibilityViolations(page);
          } else {
            await expect(
              page.getByRole("button", { name: "Tentar de novo" }),
            ).toBeVisible();
          }

          await page.getByRole("link", { name: "Voltar" }).click();
          await expect(page).toHaveURL(
            /\/pedidos\?status=ERRO_DE_ENVIO&vendedor=V02$/,
          );
          await expect(filter).toHaveValue("V02");
          await expect(list.getByText(otherSeller.nome)).toBeVisible();
        });
      }
    });
  }
}
