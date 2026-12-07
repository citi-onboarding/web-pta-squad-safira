import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page, Route } from "@playwright/test";

// E02 (US-028): the high-risk clients of the salesperson's own portfolio on
// their initial page, /clientes, in a real browser, in both themes, at
// desktop and phone widths. The API is simulated in the page with the shapes
// of the S3T05 contract (openapi.json of backend-pta-squad-safira, PR #48,
// commit 948f349).

const API = "http://localhost:3001";

const SELLER = {
  id: "3f1c2a4e-8b7d-4c6a-9e2f-1a2b3c4d5e6f",
  nome: "Patrícia Lins",
  papel: "VENDEDOR",
};

const CLIENTE_ID = "0f8b3c2a-1d4e-4f5a-8b9c-0d1e2f3a4b5c";
// 06:00 of 07/12/2026 in Recife.
const CALCULADO_EM = "2026-12-07T09:00:00.000Z";

const client = {
  id: CLIENTE_ID,
  codigoErp: "C9001",
  razaoSocial: "Construtora Exemplo Ltda",
  cnpj: "11222333000181",
  cidade: "Recife",
  uf: "PE",
  status: "ATIVO",
  codigoVendedor: "Patrícia Lins",
  vendedorNome: "Patrícia",
  limiteDisponivelCentavos: 1_200_000,
};

const high = {
  riscoId: "019a0000-0000-7000-8000-000000000101",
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

const onTime = {
  ...high,
  riscoId: "019a0000-0000-7000-8000-000000000201",
  cliente: {
    id: "019a0000-0000-7000-8000-000000000301",
    codigoErp: "C9010",
    razaoSocial: "Zeta Instalações e Materiais Elétricos do Nordeste Ltda",
    segmento: "Instaladora",
  },
  motivoPrincipal: "Comprou 60% menos nos últimos três meses.",
  prazoContato: "2026-12-14",
  contatoAtrasado: false,
};

async function simulateApi(page: Page) {
  await page.route(`${API}/**`, async (route: Route) => {
    const request = route.request();
    const url = new URL(request.url());
    const headers = {
      "Access-Control-Allow-Origin": request.headers()["origin"] ?? "*",
      "Access-Control-Allow-Credentials": "true",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Accept",
    };

    if (request.method() === "OPTIONS") {
      await route.fulfill({ status: 204, headers });
      return;
    }

    if (url.pathname === "/auth/me") {
      await route.fulfill({ status: 200, headers, json: SELLER });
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

    if (url.pathname === "/clientes") {
      await route.fulfill({
        status: 200,
        headers,
        json: { itens: [client], total: 1, pagina: 1, tamanhoPagina: 60 },
      });
      return;
    }

    if (url.pathname === "/clientes-em-risco") {
      await route.fulfill({
        status: 200,
        headers,
        json: {
          calculadoEm: CALCULADO_EM,
          segmentos: ["Construtora", "Instaladora"],
          vendedores: [{ codigoVendedor: "Patrícia Lins", nome: "Patrícia" }],
          itens: [high, onTime],
        },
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

for (const viewport of VIEWPORTS) {
  for (const theme of THEMES) {
    test.describe(`salesperson's clients at risk, ${viewport.name}, ${theme} theme`, () => {
      test.use({
        viewport: { width: viewport.width, height: viewport.height },
        colorScheme: theme,
      });

      test("the block is accessible and fits the width", async ({ page }) => {
        await simulateApi(page);
        await page.goto("/clientes");

        const block = page.getByRole("region", { name: "Clientes em risco" });
        await expect(
          block.getByText("Calculado em 07/12/2026 06:00"),
        ).toBeVisible();
        const late = block
          .getByRole("listitem")
          .filter({ hasText: "Construtora Exemplo Ltda" });
        await expect(
          late.getByText("Está há 75 dias sem comprar."),
        ).toBeVisible();
        await expect(late.getByText("Contato atrasado")).toBeVisible();
        const later = block
          .getByRole("listitem")
          .filter({ hasText: "Zeta Instalações" });
        await expect(later.getByText("Contato até 14/12/2026")).toBeVisible();
        await expect(
          block.getByRole("link", { name: "Ver todos os clientes em risco" }),
        ).toBeVisible();
        await expectNoHorizontalScroll(page);
        await expectNoAccessibilityViolations(page);
      });
    });
  }
}
