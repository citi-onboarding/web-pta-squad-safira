import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page, Route } from "@playwright/test";

// FRONT-04: the new order screen in a real browser, in both themes and at
// desktop and phone widths. The API is simulated in the page, with the shapes
// of the BACK-06 contract (openapi.json, develop 3970e60).

const API = "http://localhost:3001";

const SESSION = {
  id: "3f1c2a4e-8b7d-4c6a-9e2f-1a2b3c4d5e6f",
  nome: "Patrícia Lins",
  papel: "VENDEDOR",
};

const CLIENTE_ID = "0f8b3c2a-1d4e-4f5a-8b9c-0d1e2f3a4b5c";
const ORDER_ID = "5c3d2e1f-0a9b-4c8d-8e7f-6a5b4c3d0012";

const PRODUCTS = [
  {
    id: "7b2e4d3f-9c8e-4f6a-8b1c-2d3e4f5a0001",
    codigoErp: "P9001",
    descricao: "Cabo flexível 2,5 mm² 100 m",
    categoria: "Cabos",
    unidade: "rolo",
    precoTabelaCentavos: 28_990,
  },
  {
    id: "7b2e4d3f-9c8e-4f6a-8b1c-2d3e4f5a0002",
    codigoErp: "P9002",
    descricao: "Disjuntor bipolar 32 A",
    categoria: "Proteção",
    unidade: "un",
    precoTabelaCentavos: 4_750,
  },
];

type Line = { produtoId: string; quantidade: number };

// The order as the API would answer for these lines, with R$ 12.000,00
// available, or R$ 500,00 when `tight` (to show the over-limit warning).
function orderFor(lines: Line[], tight = false) {
  const limiteDisponivelCentavos = tight ? 50_000 : 1_200_000;
  const itens = lines.map((line) => {
    const product = PRODUCTS.find((item) => item.id === line.produtoId);
    if (!product) throw new Error("Unknown product.");
    return {
      produtoId: product.id,
      codigoErp: product.codigoErp,
      descricao: product.descricao,
      unidade: product.unidade,
      quantidade: line.quantidade,
      precoUnitarioCentavos: product.precoTabelaCentavos,
      subtotalCentavos: line.quantidade * product.precoTabelaCentavos,
    };
  });
  const totalCentavos = itens.reduce(
    (total, item) => total + item.subtotalCentavos,
    0,
  );

  return {
    id: ORDER_ID,
    numero: 12,
    status: "RASCUNHO",
    cliente: {
      id: CLIENTE_ID,
      codigoErp: "C9001",
      razaoSocial: "Construtora Exemplo Ltda",
      status: "ATIVO",
    },
    vendedor: { codigoVendedor: "Patrícia Lins", nome: "Patrícia Lins" },
    criadoPor: { id: SESSION.id, nome: SESSION.nome },
    itens,
    totalCentavos,
    numeroErp: null,
    credito: {
      limiteCreditoCentavos: 2_000_000,
      emAbertoCentavos: 500_000,
      vencidoCentavos: 1_500_000 - limiteDisponivelCentavos,
      limiteDisponivelCentavos,
    },
    disponivelAposPedidoCentavos: limiteDisponivelCentavos - totalCentavos,
    historico: [
      {
        de: null,
        para: "RASCUNHO",
        usuario: { id: SESSION.id, nome: SESSION.nome },
        motivo: null,
        em: "2026-12-01T17:00:00.000Z",
      },
    ],
    criadoEm: "2026-12-01T17:00:00.000Z",
    atualizadoEm: "2026-12-01T17:05:00.000Z",
  };
}

async function simulateApi(page: Page, initial: Line[], tight = false) {
  let lines = initial;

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
          ultimaSincronizacaoOk: "2026-12-01T13:00:00.000Z",
          ultimoResultado: "SUCESSO",
        },
      });
      return;
    }
    if (url.pathname === "/produtos") {
      const busca = (url.searchParams.get("busca") ?? "").toLowerCase();
      const itens = PRODUCTS.filter(
        (item) =>
          item.descricao.toLowerCase().includes(busca) ||
          item.codigoErp.toLowerCase().includes(busca),
      );
      await route.fulfill({
        status: 200,
        headers,
        json: { itens, total: itens.length, pagina: 1, tamanhoPagina: 20 },
      });
      return;
    }
    if (url.pathname === "/pedidos" && request.method() === "POST") {
      await route.fulfill({
        status: 201,
        headers,
        json: orderFor(lines, tight),
      });
      return;
    }
    if (url.pathname === `/pedidos/${ORDER_ID}/itens`) {
      lines = (request.postDataJSON() as { itens: Line[] }).itens;
      await route.fulfill({
        status: 200,
        headers,
        json: orderFor(lines, tight),
      });
      return;
    }
    if (url.pathname === `/pedidos/${ORDER_ID}`) {
      await route.fulfill({
        status: 200,
        headers,
        json: orderFor(lines, tight),
      });
      return;
    }

    await route.fulfill({
      status: 404,
      headers,
      json: { title: "Not Found", status: 404, detail: "Not found." },
    });
  });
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

const THEMES = ["light", "dark"] as const;
const TITLE = "Novo pedido · Construtora Exemplo Ltda";

for (const viewport of VIEWPORTS) {
  for (const theme of THEMES) {
    test.describe(`new order, ${viewport.name}, ${theme} theme`, () => {
      test.use({
        viewport: { width: viewport.width, height: viewport.height },
        colorScheme: theme,
      });

      test("an empty draft is accessible and fits the width", async ({
        page,
      }) => {
        await simulateApi(page, []);
        await page.goto(`/pedidos/novo?cliente=${CLIENTE_ID}`);

        await expect(
          page.getByRole("heading", { level: 1, name: TITLE }),
        ).toBeVisible();
        await expect(page).toHaveURL(new RegExp(`/pedidos/${ORDER_ID}/editar`));
        await expect(
          page.getByText("Nenhum item ainda. Busque um produto acima."),
        ).toBeVisible();
        await expectNoHorizontalScroll(page);
        await expectNoAccessibilityViolations(page);
      });

      test("a draft with items above the limit is accessible and fits the width", async ({
        page,
      }) => {
        await simulateApi(
          page,
          [
            { produtoId: PRODUCTS[0].id, quantidade: 2 },
            { produtoId: PRODUCTS[1].id, quantidade: 10 },
          ],
          true,
        );
        await page.goto(`/pedidos/${ORDER_ID}/editar`);

        await expect(
          page.getByText("Acima do limite disponível: o envio será barrado."),
        ).toBeVisible();
        await expectNoHorizontalScroll(page);
        await expectNoAccessibilityViolations(page);
      });

      test("search results are accessible and fit the width", async ({
        page,
      }) => {
        await simulateApi(page, []);
        await page.goto(`/pedidos/${ORDER_ID}/editar`);

        await page
          .getByRole("searchbox", {
            name: "Buscar produto por código ou descrição",
          })
          .fill("cabo");

        await expect(
          page.getByRole("button", { name: "Adicionar" }).first(),
        ).toBeVisible();
        await expectNoHorizontalScroll(page);
        await expectNoAccessibilityViolations(page);
      });
    });
  }
}

test.describe("new order flow", () => {
  test("adding a product saves the draft and shows the server's total", async ({
    page,
  }) => {
    await simulateApi(page, []);
    await page.goto(`/pedidos/novo?cliente=${CLIENTE_ID}`);

    await page
      .getByRole("searchbox", {
        name: "Buscar produto por código ou descrição",
      })
      .fill("cabo");
    await page.getByRole("button", { name: "Adicionar" }).first().click();

    const box = page.getByRole("region", { name: "Resumo do pedido" });
    await expect(box.getByText("R$ 289,90").first()).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Enviar ao ERP" }),
    ).toBeEnabled();
  });

  test("the phone bar shows the total and the available limit", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await simulateApi(page, [{ produtoId: PRODUCTS[0].id, quantidade: 2 }]);
    await page.goto(`/pedidos/${ORDER_ID}/editar`);

    const bar = page.getByRole("region", { name: "Total e envio" });
    await expect(bar.getByText("Total R$ 579,80")).toBeVisible();
    await expect(bar.getByText("Disponível R$ 12.000,00")).toBeVisible();
    await expect(bar.getByRole("button", { name: "Enviar" })).toBeEnabled();
  });
});
