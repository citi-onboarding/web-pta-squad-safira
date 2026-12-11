import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page, Route } from "@playwright/test";

// FRONT-10 (S3T05): the page "Clientes em risco" and the risk in the client
// profile in a real browser, in both themes, at desktop and phone widths.
// The API is simulated in the page with the shapes of the S3T05 contract
// (openapi.json of backend-pta-squad-safira, PR #48, commit 948f349), with
// the DistriLux answer to question 20 (PR #62, commit 94ac0d0).

const API = "http://localhost:3001";

const MANAGER = {
  id: "3f1c2a4e-8b7d-4c6a-9e2f-1a2b3c4d5e6f",
  nome: "Fernanda Cavalcanti",
  papel: "GERENTE",
};

const CLIENTE_ID = "0f8b3c2a-1d4e-4f5a-8b9c-0d1e2f3a4b5c";
const RISCO_ID = "019a0000-0000-7000-8000-000000000101";
// 06:00 of 07/12/2026 in Recife.
const CALCULADO_EM = "2026-12-07T09:00:00.000Z";

const high = {
  riscoId: RISCO_ID,
  cliente: {
    id: CLIENTE_ID,
    codigoErp: "C9001",
    razaoSocial: "Construtora Exemplo Ltda",
    segmento: "Construtora",
  },
  codigoVendedor: "Patrícia Lins",
  vendedorNome: "Patrícia",
  faixa: "ALTO",
  motivoPrincipal: "Está há 75 dias sem comprar.",
  calculadoEm: CALCULADO_EM,
  ultimaCompraEm: "2026-09-23",
  faturamento12MesesCentavos: 4_830_000,
  contato: null,
  prazoContato: "2026-12-04",
  contatoAtrasado: true,
};

const medium = {
  ...high,
  riscoId: "019a0000-0000-7000-8000-000000000102",
  cliente: {
    id: "019a0000-0000-7000-8000-000000000003",
    codigoErp: "C9003",
    razaoSocial: "Elétrica Exemplo Ltda",
    segmento: "Revenda",
  },
  codigoVendedor: "Juliana Freitas",
  vendedorNome: "Juliana",
  faixa: "MEDIO",
  motivoPrincipal: "Comprou 35% menos neste semestre.",
  ultimaCompraEm: "2026-11-10",
  faturamento12MesesCentavos: 1_870_000,
  prazoContato: null,
  contatoAtrasado: false,
};

const profile = {
  id: CLIENTE_ID,
  codigoErp: "C9001",
  razaoSocial: "Construtora Exemplo Ltda",
  cnpj: "11222333000181",
  cidade: "Recife",
  uf: "PE",
  segmento: "Construtora",
  contratoVencidoEm: null,
  status: "ATIVO",
  codigoVendedor: "Patrícia Lins",
  vendedorNome: "Patrícia",
  credito: {
    limiteCreditoCentavos: 2_000_000,
    emAbertoCentavos: 500_000,
    vencidoCentavos: 0,
    pedidosNaoFaturadosCentavos: 0,
    limiteDisponivelCentavos: 1_500_000,
  },
  titulosVencidos: [],
  ultimoPedidoEm: null,
  risco: {
    faixa: "ALTO",
    motivoPrincipal: "Está há 75 dias sem comprar.",
    calculadoEm: CALCULADO_EM,
  },
  ultimaSincronizacao: {
    clientesEm: "2026-12-07T13:00:00.000Z",
    titulosEm: "2026-12-07T13:00:00.000Z",
  },
};

async function simulateApi(page: Page) {
  let contact: {
    em: string;
    porNome: string;
    resultado: string;
    proximaAcao: string;
  } | null = null;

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
      await route.fulfill({ status: 200, headers, json: MANAGER });
      return;
    }

    if (url.pathname === "/sync/status") {
      await route.fulfill({
        status: 200,
        headers,
        json: {
          ultimaSincronizacaoOk: "2026-12-07T13:00:00.000Z",
          ultimoResultado: "SUCESSO",
        },
      });
      return;
    }

    if (url.pathname === "/clientes-em-risco") {
      const vendedor = url.searchParams.get("vendedor");
      const segmento = url.searchParams.get("segmento");
      const itens = [{ ...high, contato: contact }, medium].filter(
        (item) =>
          (!vendedor || item.codigoVendedor === vendedor) &&
          (!segmento || item.cliente.segmento === segmento),
      );
      await route.fulfill({
        status: 200,
        headers,
        json: {
          calculadoEm: CALCULADO_EM,
          segmentos: ["Construtora", "Revenda"],
          vendedores: [
            { codigoVendedor: "Juliana Freitas", nome: "Juliana" },
            { codigoVendedor: "Patrícia Lins", nome: "Patrícia" },
          ],
          itens,
        },
      });
      return;
    }

    if (url.pathname === `/clientes-em-risco/${RISCO_ID}/contato`) {
      const body = request.postDataJSON() as {
        resultado: string;
        proximaAcao: string;
      };
      // 10:30 of 08/12/2026 in Recife.
      contact = {
        em: "2026-12-08T13:30:00.000Z",
        porNome: MANAGER.nome,
        resultado: body.resultado,
        proximaAcao: body.proximaAcao,
      };
      await route.fulfill({
        status: 200,
        headers,
        json: { ...high, contato: contact, contatoAtrasado: false },
      });
      return;
    }

    if (url.pathname === `/clientes/${CLIENTE_ID}`) {
      await route.fulfill({ status: 200, headers, json: profile });
      return;
    }

    if (url.pathname === "/pedidos") {
      await route.fulfill({
        status: 200,
        headers,
        json: { itens: [], total: 0, pagina: 1, tamanhoPagina: 5 },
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

// Radix and the color transitions animate the dialog; axe reads colors only
// once they settle.
async function waitForAnimations(page: Page) {
  await page.waitForFunction(() => document.getAnimations().length === 0);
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

for (const viewport of VIEWPORTS) {
  for (const theme of THEMES) {
    test.describe(`clients at risk, ${viewport.name}, ${theme} theme`, () => {
      test.use({
        viewport: { width: viewport.width, height: viewport.height },
        colorScheme: theme,
      });

      test.beforeEach(async ({ page }) => {
        await simulateApi(page);
      });

      test("the list is accessible and fits the width", async ({ page }) => {
        await page.goto("/clientes-em-risco");

        await expect(
          page.getByRole("heading", { level: 1, name: "Clientes em risco" }),
        ).toBeVisible();
        await expect(
          page.getByText("Calculado em 07/12/2026 06:00"),
        ).toBeVisible();
        await expect(
          page.getByRole("link", { name: "Construtora Exemplo Ltda" }),
        ).toBeVisible();
        // The table on the desktop, the cards on the phone: the visible one.
        await expect(
          page.getByText("Contato atrasado").filter({ visible: true }).first(),
        ).toBeVisible();
        await expectNoHorizontalScroll(page);
        await expectNoAccessibilityViolations(page);
      });

      test("the dialog to record a contact is accessible", async ({ page }) => {
        await page.goto("/clientes-em-risco");

        await page
          .getByRole("button", {
            name: "Registrar contato com Construtora Exemplo Ltda",
          })
          .filter({ visible: true })
          .click();
        const dialog = page.getByRole("dialog", { name: "Registrar contato" });
        await expect(dialog).toBeVisible();
        // The errors of the fields are part of the check.
        await dialog.getByRole("button", { name: "Registrar contato" }).click();
        await expect(dialog.getByText("Escolha o resultado.")).toBeVisible();
        await waitForAnimations(page);
        await expectNoAccessibilityViolations(page);
      });

      test("the risk in the profile is accessible", async ({ page }) => {
        await page.goto(`/clientes/${CLIENTE_ID}`);

        const card = page.getByRole("region", {
          name: "Risco de deixar de comprar",
        });
        await expect(card.getByText("Risco alto")).toBeVisible();
        await expect(
          card.getByText("Calculado em 07/12/2026 06:00"),
        ).toBeVisible();
        await expect(card.getByText("Contato atrasado")).toBeVisible();
        await expectNoHorizontalScroll(page);
        await expectNoAccessibilityViolations(page);
      });
    });
  }
}

test.describe("clients at risk, phone cards", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("each client is a card with every field", async ({ page }) => {
    await simulateApi(page);
    await page.goto("/clientes-em-risco");

    const card = page
      .getByRole("list", { name: "Clientes em risco" })
      .getByRole("listitem")
      .filter({ hasText: "Construtora Exemplo Ltda" });
    for (const text of [
      "Faixa",
      "Risco alto",
      "Está há 75 dias sem comprar.",
      "23/09/2026",
      "R$ 48.300,00",
      "Contato atrasado",
    ]) {
      await expect(card.getByText(text)).toBeVisible();
    }
  });
});

test.describe("clients at risk, recording a contact", () => {
  test("the manager records the result and the next action and the row shows them", async ({
    page,
  }) => {
    await simulateApi(page);
    await page.goto("/clientes-em-risco");

    await page
      .getByRole("button", {
        name: "Registrar contato com Construtora Exemplo Ltda",
      })
      .filter({ visible: true })
      .click();
    const dialog = page.getByRole("dialog", { name: "Registrar contato" });
    await dialog
      .getByRole("combobox", { name: "Resultado" })
      .selectOption({ label: "Vai voltar a comprar" });
    await dialog
      .getByRole("textbox", { name: "Próxima ação" })
      .fill("Ligar na segunda para fechar o pedido.");
    await dialog.getByRole("button", { name: "Registrar contato" }).click();

    const recorded = page
      .getByRole("table", { name: "Clientes em risco" })
      .getByText(
        "Contato em 08/12/2026 por Fernanda Cavalcanti: Vai voltar a comprar. Próxima ação: Ligar na segunda para fechar o pedido.",
      );
    await expect(recorded).toBeVisible();
    await expect(recorded).toBeFocused();
    await expect(
      page.getByText("Contato com Construtora Exemplo Ltda registrado."),
    ).toBeVisible();
  });

  test("the salesperson filter goes to the address and the list", async ({
    page,
  }) => {
    await simulateApi(page);
    await page.goto("/clientes-em-risco");

    await page.getByRole("combobox", { name: "Vendedor" }).selectOption({
      label: "Juliana",
    });

    await expect(page).toHaveURL(/vendedor=Juliana\+Freitas/);
    await expect(
      page.getByRole("link", { name: "Construtora Exemplo Ltda" }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("link", { name: "Elétrica Exemplo Ltda" }),
    ).toBeVisible();
  });
});

test.describe("clients at risk, filters in the browser", () => {
  test("the band column reads Faixa", async ({ page }) => {
    await simulateApi(page);
    await page.goto("/clientes-em-risco");

    await expect(
      page
        .getByRole("table", { name: "Clientes em risco" })
        .getByRole("columnheader", { name: "Faixa" }),
    ).toBeVisible();
  });

  test("only the late contacts, kept in the address and never sent", async ({
    page,
  }) => {
    const queries: string[] = [];
    page.on("request", (request) => {
      const url = new URL(request.url());
      if (request.method() === "GET" && url.pathname === "/clientes-em-risco") {
        queries.push(url.search);
      }
    });
    await simulateApi(page);
    await page.goto("/clientes-em-risco");
    await expect(
      page.getByRole("link", { name: "Elétrica Exemplo Ltda" }),
    ).toBeVisible();

    await page
      .getByRole("checkbox", { name: "Só com contato atrasado" })
      .check();

    await expect(page).toHaveURL(/atrasado=1/);
    await expect(
      page.getByRole("link", { name: "Elétrica Exemplo Ltda" }),
    ).toHaveCount(0);
    await expect(
      page
        .getByRole("link", { name: "Construtora Exemplo Ltda" })
        .filter({ visible: true }),
    ).toBeVisible();
    expect(queries.every((query) => !query.includes("atrasado"))).toBe(true);
    await expectNoAccessibilityViolations(page);
  });
});
