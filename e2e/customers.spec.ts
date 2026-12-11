import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page, Route } from "@playwright/test";

// FRONT-03: the client list and the client profile in a real browser, in both
// themes and at desktop and phone widths. The API is simulated in the page,
// with the shapes of the BACK-05 and BACK-03 contracts.

const API = "http://localhost:3001";

const SESSION = {
  id: "3f1c2a4e-8b7d-4c6a-9e2f-1a2b3c4d5e6f",
  nome: "Patrícia Lins",
  papel: "VENDEDOR",
};

const EXEMPLO_ID = "0f8b3c2a-1d4e-4f5a-8b9c-0d1e2f3a4b5c";
const BLOQUEADO_ID = "5c6d7e8f-9a0b-4c1d-8e2f-3a4b5c6d7e8f";
const OTHER_PORTFOLIO_ID = "9e8d7c6b-5a4f-4e3d-8c2b-1a0f9e8d7c6b";

const CLIENTS = [
  {
    id: EXEMPLO_ID,
    codigoErp: "C9001",
    razaoSocial: "Construtora Exemplo Ltda",
    cnpj: "11222333000181",
    cidade: "Recife",
    uf: "PE",
    status: "ATIVO",
    codigoVendedor: "V01",
    vendedorNome: "Patrícia Lins",
    limiteDisponivelCentavos: 1_200_000,
  },
  {
    id: BLOQUEADO_ID,
    codigoErp: "C0044",
    razaoSocial: "Distribuidora Acima do Limite e Materiais Elétricos SA",
    cnpj: "44555666000199",
    cidade: "Caruaru",
    uf: "PE",
    status: "BLOQUEADO",
    codigoVendedor: "V01",
    vendedorNome: "Patrícia Lins",
    limiteDisponivelCentavos: -250_000,
  },
];

function profileOf(client: (typeof CLIENTS)[number]) {
  const overLimit = client.limiteDisponivelCentavos < 0;

  return {
    ...client,
    segmento: "Revenda de materiais elétricos",
    contratoVencidoEm: null,
    credito: {
      limiteCreditoCentavos: 2_000_000,
      emAbertoCentavos: overLimit ? 1_950_000 : 500_000,
      vencidoCentavos: 300_000,
      pedidosNaoFaturadosCentavos: 0,
      limiteDisponivelCentavos: client.limiteDisponivelCentavos,
    },
    titulosVencidos: [
      {
        numero: "NF-1201",
        parcela: 2,
        valorCentavos: 300_000,
        vencimento: "2026-11-17",
        diasEmAtraso: 10,
      },
    ],
    ultimoPedidoEm: null,
    risco: null,
    ultimaSincronizacao: {
      clientesEm: "2026-11-28T13:00:00.000Z",
      titulosEm: "2026-11-28T13:00:00.000Z",
    },
  };
}

function matches(client: (typeof CLIENTS)[number], busca: string) {
  const term = busca.toLowerCase();
  const digits = busca.replace(/\D/g, "");

  return (
    client.razaoSocial.toLowerCase().includes(term) ||
    client.codigoErp.toLowerCase().includes(term) ||
    (digits !== "" && client.cnpj.includes(digits))
  );
}

async function simulateApi(page: Page) {
  await page.route(`${API}/**`, async (route: Route) => {
    const request = route.request();
    const url = new URL(request.url());
    const headers = {
      "Access-Control-Allow-Origin": request.headers()["origin"] ?? "*",
      "Access-Control-Allow-Credentials": "true",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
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
          ultimaSincronizacaoOk: "2026-11-28T13:00:00.000Z",
          ultimoResultado: "SUCESSO",
        },
      });
      return;
    }

    // E02: the salesperson's high-risk block is out of this file's scope.
    if (url.pathname === "/clientes-em-risco") {
      await route.fulfill({
        status: 200,
        headers,
        json: { calculadoEm: null, segmentos: [], vendedores: [], itens: [] },
      });
      return;
    }

    if (url.pathname === "/clientes") {
      const busca = url.searchParams.get("busca") ?? "";
      const itens = CLIENTS.filter((client) => matches(client, busca));
      await route.fulfill({
        status: 200,
        headers,
        json: { itens, total: itens.length, pagina: 1, tamanhoPagina: 60 },
      });
      return;
    }

    const client = CLIENTS.find(
      (candidate) => url.pathname === `/clientes/${candidate.id}`,
    );
    if (client) {
      await route.fulfill({ status: 200, headers, json: profileOf(client) });
      return;
    }

    await route.fulfill({
      status: 404,
      headers,
      json: { title: "Not Found", status: 404, detail: "Client not found." },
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
  { name: "tablet", width: 800, height: 1024 },
  { name: "phone", width: 390, height: 844 },
] as const;

const THEMES = ["light", "dark"] as const;

for (const viewport of VIEWPORTS) {
  for (const theme of THEMES) {
    test.describe(`clients, ${viewport.name}, ${theme} theme`, () => {
      test.use({
        viewport: { width: viewport.width, height: viewport.height },
        colorScheme: theme,
      });

      test.beforeEach(async ({ page }) => {
        await simulateApi(page);
      });

      test("the list is accessible and fits the width", async ({ page }) => {
        await page.goto("/clientes");

        await expect(
          page.getByRole("heading", { level: 1, name: "Clientes" }),
        ).toBeVisible();
        await expect(
          page.getByRole("link", { name: "Construtora Exemplo Ltda" }).first(),
        ).toBeVisible();
        await expectNoHorizontalScroll(page);
        await expectNoAccessibilityViolations(page);
      });

      test("the profile is accessible and fits the width", async ({ page }) => {
        await page.goto(`/clientes/${EXEMPLO_ID}`);

        await expect(
          page.getByRole("heading", {
            level: 1,
            name: "Construtora Exemplo Ltda",
          }),
        ).toBeVisible();
        await expect(
          page.getByRole("heading", { name: "Limite disponível" }),
        ).toBeVisible();
        await expectNoHorizontalScroll(page);
        await expectNoAccessibilityViolations(page);
      });

      test("a blocked client is accessible and fits the width", async ({
        page,
      }) => {
        await page.goto(`/clientes/${BLOQUEADO_ID}`);

        await expect(
          page.getByRole("button", { name: "+ Novo pedido" }),
        ).toBeDisabled();
        await expect(
          page.getByText("Cliente bloqueado: não pode receber pedido novo."),
        ).toBeVisible();
        await expectNoHorizontalScroll(page);
        await expectNoAccessibilityViolations(page);
      });

      test("a client that was not found is accessible and fits the width", async ({
        page,
      }) => {
        await page.goto(`/clientes/${OTHER_PORTFOLIO_ID}`);

        await expect(page.getByText("Cliente não encontrado.")).toBeVisible();
        await expect(
          page.getByRole("heading", { level: 1, name: "Ficha do cliente" }),
        ).toBeAttached();
        await expectNoHorizontalScroll(page);
        await expectNoAccessibilityViolations(page);
      });
    });
  }
}

test.describe("clients flow", () => {
  test.beforeEach(async ({ page }) => {
    await simulateApi(page);
  });

  test("searching by CNPJ with punctuation, opening the profile and coming back keeps the search", async ({
    page,
  }) => {
    await page.goto("/clientes");

    await page
      .getByRole("searchbox", { name: /Buscar por nome, código ou CNPJ/ })
      .fill("44.555.666/0001-99");

    await expect(page).toHaveURL(/busca=44.555.666/);
    await expect(
      page.getByRole("table").getByRole("link", {
        name: "Distribuidora Acima do Limite e Materiais Elétricos SA",
      }),
    ).toBeVisible();
    await expect(
      page
        .getByRole("table")
        .getByRole("link", { name: "Construtora Exemplo Ltda" }),
    ).toHaveCount(0);

    await page
      .getByRole("table")
      .getByRole("link", {
        name: "Distribuidora Acima do Limite e Materiais Elétricos SA",
      })
      .click();
    await expect(page).toHaveURL(new RegExp(`/clientes/${BLOQUEADO_ID}$`));

    await page.getByRole("link", { name: "Voltar para Clientes" }).click();

    await expect(
      page.getByRole("searchbox", { name: /Buscar por nome, código ou CNPJ/ }),
    ).toHaveValue("44.555.666/0001-99");
  });

  test("a search without results says so", async ({ page }) => {
    await page.goto("/clientes?busca=inexistente");

    await expect(page.getByText(/Nenhum cliente/)).toBeVisible();
  });
});
