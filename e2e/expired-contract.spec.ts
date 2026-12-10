import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page, Route } from "@playwright/test";

// S3T15: a client with an expired contract in a real browser, at desktop and
// phone widths, in both themes. The API is simulated with the shapes of
// backend-pta-squad-safira develop 339410f.

const API = "http://localhost:3001";
const CLIENTE_ID = "0f8b3c2a-1d4e-4f5a-8b9c-0d1e2f3a4b5c";
const ORDER_ID = "5c3d2e1f-0a9b-4c8d-8e7f-6a5b4c3d0012";
const SESSION = {
  id: "3f1c2a4e-8b7d-4c6a-9e2f-1a2b3c4d5e6f",
  nome: "Patrícia Lins",
  papel: "VENDEDOR",
};
const WARNING =
  "Contrato do cliente vencido em 09/12/2026. O pedido não pode ser enviado até a renovação do contrato. Fale com a gerente comercial.";

const credit = {
  limiteCreditoCentavos: 2_000_000,
  emAbertoCentavos: 500_000,
  vencidoCentavos: 300_000,
  pedidosNaoFaturadosCentavos: 0,
  limiteDisponivelCentavos: 1_200_000,
};

const profile = {
  id: CLIENTE_ID,
  codigoErp: "C9006",
  razaoSocial: "Construtora Exemplo Ltda",
  cnpj: "11222333000181",
  cidade: "Recife",
  uf: "PE",
  segmento: "Construtora",
  status: "ATIVO",
  codigoVendedor: "V01",
  vendedorNome: "Patrícia Lins",
  credito: credit,
  titulosVencidos: [],
  ultimoPedidoEm: null,
  risco: null,
  ultimaSincronizacao: { clientesEm: null, titulosEm: null },
  contratoVencidoEm: "2026-12-09",
};

const order = {
  id: ORDER_ID,
  numero: 12,
  status: "RASCUNHO",
  cliente: {
    id: CLIENTE_ID,
    codigoErp: "C9006",
    razaoSocial: "Construtora Exemplo Ltda",
    status: "ATIVO",
    contratoVencidoEm: "2026-12-09",
  },
  vendedor: { codigoVendedor: "V01", nome: "Patrícia Lins" },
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
  totalCentavos: 57_980,
  numeroErp: null,
  credito: credit,
  disponivelAposPedidoCentavos: 1_142_020,
  historico: [],
  criadoEm: "2026-12-03T12:00:00.000Z",
  atualizadoEm: "2026-12-03T12:05:00.000Z",
};

async function simulateApi(page: Page) {
  await page.route(`${API}/**`, async (route: Route) => {
    const request = route.request();
    const { pathname } = new URL(request.url());
    const headers = {
      "Access-Control-Allow-Origin": request.headers()["origin"] ?? "*",
      "Access-Control-Allow-Credentials": "true",
      "Access-Control-Allow-Methods": "GET, POST, PUT, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Accept",
    };
    const answers: Record<string, unknown> = {
      "/auth/me": SESSION,
      "/sync/status": {
        ultimaSincronizacaoOk: "2026-12-03T11:00:00.000Z",
        ultimoResultado: "SUCESSO",
      },
      [`/clientes/${CLIENTE_ID}`]: profile,
      [`/pedidos/${ORDER_ID}`]: order,
      "/pedidos": { itens: [], total: 0, pagina: 1, tamanhoPagina: 25 },
    };

    if (request.method() === "OPTIONS") {
      await route.fulfill({ status: 204, headers });
    } else if (pathname in answers) {
      await route.fulfill({ status: 200, headers, json: answers[pathname] });
    } else {
      await route.fulfill({
        status: 404,
        headers,
        json: { title: "Not Found", status: 404, detail: "Not found." },
      });
    }
  });
}

async function expectAccessiblePage(page: Page) {
  const accessibility = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(accessibility.violations).toEqual([]);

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
  for (const colorScheme of ["light", "dark"] as const) {
    test.describe(`expired contract, ${viewport.name}, ${colorScheme}`, () => {
      test.use({
        viewport: { width: viewport.width, height: viewport.height },
        colorScheme,
      });

      test.beforeEach(async ({ page }) => {
        await simulateApi(page);
      });

      test("warns on the client's profile", async ({ page }) => {
        await page.goto(`/clientes/${CLIENTE_ID}`);

        await expect(page.getByText(WARNING)).toBeVisible();
        await expect(
          page.getByRole("link", { name: "+ Novo pedido" }),
        ).toBeVisible();
        await expectAccessiblePage(page);
      });

      test("warns on the order screen and does not send", async ({ page }) => {
        await page.goto(`/pedidos/${ORDER_ID}/editar`);

        await expect(page.getByText(WARNING)).toBeVisible();
        await expect(
          page.getByRole("button", { name: "Enviar ao ERP" }),
        ).toBeDisabled();
        await expect(
          page.getByText(
            "O pedido não pode ser enviado até a renovação do contrato.",
            { exact: true },
          ),
        ).toBeVisible();
        if (viewport.name === "phone") {
          const bar = page.getByRole("region", { name: "Total e envio" });
          await expect(
            bar.getByRole("button", { name: "Enviar" }),
          ).toBeDisabled();
          await expect(
            bar.getByText("Contrato vencido: envio bloqueado."),
          ).toBeVisible();
        }
        await expectAccessiblePage(page);
      });

      test("warns on the order page", async ({ page }) => {
        await page.goto(`/pedidos/${ORDER_ID}`);

        await expect(page.getByText(WARNING)).toBeVisible();
        await expectAccessiblePage(page);
      });
    });
  }
}
