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
  // P9003 to P9010, R$ 10,00 each, for an order of 10 items.
  ...Array.from({ length: 8 }, (_, index) => {
    const n = String(index + 3).padStart(2, "0");
    return {
      id: `7b2e4d3f-9c8e-4f6a-8b1c-2d3e4f5a00${n}`,
      codigoErp: `P90${n}`,
      descricao: `Tomada 2P+T 10 A modelo ${n}`,
      categoria: "Tomadas",
      unidade: "un",
      precoTabelaCentavos: 1_000,
    };
  }),
];

// The client profile of BACK-05, for the path that starts there.
const CLIENT_PROFILE = {
  id: CLIENTE_ID,
  codigoErp: "C9001",
  razaoSocial: "Construtora Exemplo Ltda",
  cnpj: "11222333000181",
  cidade: "Recife",
  uf: "PE",
  status: "ATIVO",
  codigoVendedor: "V01",
  vendedorNome: "Patrícia Lins",
  limiteDisponivelCentavos: 1_200_000,
  segmento: "Revenda de materiais elétricos",
  contratoVencidoEm: null,
  credito: {
    limiteCreditoCentavos: 2_000_000,
    emAbertoCentavos: 500_000,
    vencidoCentavos: 300_000,
    pedidosNaoFaturadosCentavos: 0,
    limiteDisponivelCentavos: 1_200_000,
  },
  titulosVencidos: [],
  ultimoPedidoEm: null,
  risco: null,
  ultimaSincronizacao: {
    clientesEm: "2026-11-28T13:00:00.000Z",
    titulosEm: "2026-11-28T13:00:00.000Z",
  },
};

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
      contratoVencidoEm: null,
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
      pedidosNaoFaturadosCentavos: 0,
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

// Returns how many drafts the page asked to open.
async function simulateApi(page: Page, initial: Line[], tight = false) {
  let lines = initial;
  const calls = { opened: 0 };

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
      const pagina = Number(url.searchParams.get("pagina"));
      const tamanhoPagina = 20;
      const itens = PRODUCTS.slice(
        (pagina - 1) * tamanhoPagina,
        pagina * tamanhoPagina,
      );
      await route.fulfill({
        status: 200,
        headers,
        json: { itens, total: PRODUCTS.length, pagina, tamanhoPagina },
      });
      return;
    }
    if (url.pathname === `/clientes/${CLIENTE_ID}`) {
      await route.fulfill({ status: 200, headers, json: CLIENT_PROFILE });
      return;
    }
    if (url.pathname === "/pedidos" && request.method() === "POST") {
      calls.opened += 1;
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

  return calls;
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

      if (viewport.name === "phone") {
        test("aligns the compact item card at 390 px", async ({ page }) => {
          await simulateApi(page, [
            { produtoId: PRODUCTS[0].id, quantidade: 2 },
          ]);
          await page.goto(`/pedidos/${ORDER_ID}/editar`);

          const card = page
            .getByRole("list", { name: "Itens do pedido" })
            .getByRole("listitem")
            .first();
          await expect(card).toBeVisible();
          for (const label of ["Código", "Produto", "Un"]) {
            const term = card.getByText(label, { exact: true });
            const value = term.locator("xpath=following-sibling::dd[1]");
            const [termBox, valueBox] = await Promise.all([
              term.boundingBox(),
              value.boundingBox(),
            ]);
            expect(termBox).not.toBeNull();
            expect(valueBox).not.toBeNull();
            expect(valueBox!.x).toBeGreaterThan(termBox!.x);
            expect(Math.abs(valueBox!.y - termBox!.y)).toBeLessThan(16);
          }

          for (const label of ["Preço de tabela", "Subtotal"]) {
            const pair = card
              .getByText(label, { exact: true })
              .locator("xpath=..");
            await expect(pair).not.toHaveCSS("border-top-width", "0px");
          }
          // DESIGN.md: touch targets at least 40 px.
          for (const name of [
            `Aumentar quantidade de ${PRODUCTS[0].descricao}`,
            `Diminuir quantidade de ${PRODUCTS[0].descricao}`,
          ]) {
            const step = card.getByRole("button", { name });
            await expect(step).toBeVisible();
            const box = await step.boundingBox();
            expect(box).not.toBeNull();
            expect(box!.width).toBeGreaterThanOrEqual(40);
            expect(box!.height).toBeGreaterThanOrEqual(40);
          }

          await expectNoHorizontalScroll(page);
          await expectNoAccessibilityViolations(page);
          const subtotal = await card
            .getByText("Subtotal", { exact: true })
            .boundingBox();
          const remove = await card
            .getByRole("button", { name: "Remover" })
            .boundingBox();
          expect(subtotal).not.toBeNull();
          expect(remove).not.toBeNull();
          expect(subtotal!.y).toBeGreaterThanOrEqual(remove!.y - 2);
          expect(subtotal!.y).toBeLessThan(remove!.y + remove!.height);
        });
      }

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

// A common laptop width: with the side menu and the order summary, the items
// table has the least room of the desktop layouts.
test.describe("new order, 1280 px laptop", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("the items table fits without scrolling sideways", async ({ page }) => {
    await simulateApi(page, [
      { produtoId: PRODUCTS[0].id, quantidade: 2 },
      { produtoId: PRODUCTS[1].id, quantidade: 10 },
    ]);
    await page.goto(`/pedidos/${ORDER_ID}/editar`);

    const container = page.locator('[data-slot="table-container"]').first();
    await expect(container).toBeVisible();
    const overflow = await container.evaluate(
      (element) => element.scrollWidth - element.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
    await expectNoHorizontalScroll(page);

    // Without the phone buttons, the field keeps the browser's own arrows.
    const table = page.getByRole("table", { name: "Itens do pedido" });
    await expect(
      table.getByRole("button", {
        name: `Aumentar quantidade de ${PRODUCTS[0].descricao}`,
      }),
    ).toBeHidden();
    await expect(
      table.getByRole("spinbutton", {
        name: `Quantidade de ${PRODUCTS[0].descricao}`,
      }),
    ).toHaveCSS("appearance", "auto");
  });
});

test.describe("new order flow", () => {
  // "Pronto quando" of FRONT-04: from the client profile, an order of 10
  // items at 390 px without horizontal scroll, and the same draft after a
  // reload.
  test("builds a 10-item order from the client profile at 390 px and finds it after a reload", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const calls = await simulateApi(page, []);
    await page.goto(`/clientes/${CLIENTE_ID}`);

    await page.getByRole("link", { name: "+ Novo pedido" }).click();

    await expect(
      page.getByRole("heading", { level: 1, name: TITLE }),
    ).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`/pedidos/${ORDER_ID}/editar$`));

    const search = page.getByRole("searchbox", {
      name: "Buscar produto por código ou descrição",
    });
    for (const product of PRODUCTS) {
      await search.fill(product.codigoErp);
      await page
        .getByRole("button", {
          name: `Adicionar ${product.descricao}`,
          exact: true,
        })
        .click();
      await expect(search).toHaveValue(product.codigoErp);
    }

    // R$ 289,90 + R$ 47,50 + 8 × R$ 10,00, as the simulated server answers.
    const bar = page.getByRole("region", { name: "Total e envio" });
    await expect(page.getByText("Itens do pedido (10/50)")).toBeVisible();
    await expect(bar.getByText("Total R$ 417,40")).toBeVisible();
    await expectNoHorizontalScroll(page);
    const saved = await page
      .getByText(/^Rascunho #12 salvo automaticamente às \d{2}:\d{2}$/)
      .textContent();
    if (!saved) throw new Error("The save time is not shown.");

    await page.reload();

    await expect(page).toHaveURL(new RegExp(`/pedidos/${ORDER_ID}/editar$`));
    await expect(
      page.getByRole("heading", { level: 1, name: TITLE }),
    ).toBeVisible();
    await expect(page.getByText("Itens do pedido (10/50)")).toBeVisible();
    await expect(bar.getByText("Total R$ 417,40")).toBeVisible();
    await expect(page.getByText(saved, { exact: true })).toBeVisible();
    for (const product of PRODUCTS) {
      await expect(
        page.getByText(product.descricao, { exact: true }).first(),
      ).toBeAttached();
    }
    await expectNoHorizontalScroll(page);
    expect(calls.opened).toBe(1);
  });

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
