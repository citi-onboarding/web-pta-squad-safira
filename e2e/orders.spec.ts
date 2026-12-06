import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page, Route } from "@playwright/test";

// FRONT-06: the order list in a real browser, at desktop and phone widths.
// The API is simulated in the page with the shapes of the BACK-10 contract
// (GET /pedidos, PR #41 of backend-pta-squad-safira, commit f3a0bcd) and of
// BACK-06 for the order.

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

const vendedor = { codigoVendedor: "Patrícia Lins", nome: "Patrícia Lins" };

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
  cliente: { ...cliente, status: "ATIVO" },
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
  historico: [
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

// Answers the API and keeps the query of every GET /pedidos.
async function simulateApi(page: Page) {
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
      await route.fulfill({ status: 200, headers, json: SESSION });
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
    if (url.pathname === "/pedidos") {
      const query = Object.fromEntries(url.searchParams);
      listQueries.push(query);
      const itens = [failed, sent].filter(
        (item) => query.status === undefined || item.status === query.status,
      );
      await route.fulfill({
        status: 200,
        headers,
        json: { itens, total: itens.length, pagina: 1, tamanhoPagina: 25 },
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
