import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page, Route } from "@playwright/test";

// S3T18: vacation substitutes in a real browser, at desktop and phone widths,
// in both themes. The API is simulated with the shapes of
// backend-pta-squad-safira develop 4c309d0.

const API = "http://localhost:3001";
const CLIENTE_ID = "0f8b3c2a-1d4e-4f5a-8b9c-0d1e2f3a4b5c";
const ORDER_ID = "5c3d2e1f-0a9b-4c8d-8e7f-6a5b4c3d0012";
const SUBSTITUTION_ID = "9d8c7b6a-5f4e-4d3c-8b2a-1f0e9d8c7b6a";
const NOTICE = "Você está cobrindo a carteira de Patrícia até 11/12/2026.";
const LABEL = "Carteira de Patrícia";

const patricia = {
  id: "3f1c2a4e-8b7d-4c6a-9e2f-1a2b3c4d5e6f",
  nome: "Patrícia",
  codigoVendedor: "Patrícia Lins",
};
const juliana = {
  id: "1b2c3d4e-5f6a-4b7c-8d9e-0f1a2b3c4d5e",
  nome: "Juliana",
  codigoVendedor: "Juliana Freitas",
};
const substitution = {
  id: SUBSTITUTION_ID,
  vendedor: patricia,
  substituto: juliana,
  inicio: "2026-12-10",
  fim: "2026-12-11",
  situacao: "EM_VIGOR",
  motivoSemEfeito: null,
  criadoEm: "2026-12-10T12:00:00.000Z",
};
// The substitute was deactivated after it was created.
const withoutEffect = {
  ...substitution,
  vendedor: juliana,
  substituto: patricia,
  id: "7b6a5f4e-3d2c-4b1a-8f0e-9d8c7b6a5f4e",
  inicio: "2026-12-14",
  fim: "2026-12-18",
  situacao: "SEM_EFEITO",
  motivoSemEfeito: "SUBSTITUTO_INATIVO",
};

const manager = {
  id: "7a2b4c6d-1e3f-4a5b-8c7d-9e0f1a2b3c4d",
  nome: "Fernanda Cavalcanti",
  papel: "GERENTE",
  substituicoesEmVigor: [],
};
const substitute = {
  id: juliana.id,
  nome: "Juliana",
  papel: "VENDEDOR",
  substituicoesEmVigor: [
    {
      id: SUBSTITUTION_ID,
      vendedorNome: "Patrícia",
      codigoVendedor: "Patrícia Lins",
      fim: "2026-12-11",
    },
  ],
};

const credit = {
  limiteCreditoCentavos: 2_000_000,
  emAbertoCentavos: 500_000,
  vencidoCentavos: 0,
  pedidosNaoFaturadosCentavos: 0,
  limiteDisponivelCentavos: 1_500_000,
};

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
  limiteDisponivelCentavos: 1_500_000,
};

const order = {
  id: ORDER_ID,
  numero: 12,
  status: "RASCUNHO",
  cliente: {
    id: CLIENTE_ID,
    codigoErp: "C9001",
    razaoSocial: "Construtora Exemplo Ltda",
    status: "ATIVO",
    // Required since the expired-contract block (S3T15): without it the
    // order page refuses the answer and never shows the portfolio label.
    contratoVencidoEm: null,
  },
  vendedor: { codigoVendedor: "Patrícia Lins", nome: "Patrícia" },
  criadoPor: { id: juliana.id, nome: "Juliana" },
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
  disponivelAposPedidoCentavos: 1_442_020,
  historico: [],
  criadoEm: "2026-12-10T12:00:00.000Z",
  atualizadoEm: "2026-12-10T12:05:00.000Z",
};

async function simulateApi(page: Page, session: object) {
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
      "/auth/me": session,
      "/sync/status": {
        ultimaSincronizacaoOk: "2026-12-10T11:00:00.000Z",
        ultimoResultado: "SUCESSO",
      },
      "/substituicoes": { itens: [substitution, withoutEffect] },
      "/substituicoes/vendedores": [juliana, patricia],
      "/clientes": {
        itens: [client],
        total: 1,
        pagina: 1,
        tamanhoPagina: 60,
      },
      "/clientes-em-risco": {
        calculadoEm: null,
        segmentos: [],
        vendedores: [],
        itens: [],
      },
      "/pedidos": {
        itens: [
          {
            id: ORDER_ID,
            numero: 12,
            cliente: order.cliente,
            vendedor: order.vendedor,
            criadoEm: order.criadoEm,
            status: order.status,
            numeroErp: null,
            totalCentavos: order.totalCentavos,
            criadoPor: order.criadoPor,
          },
        ],
        total: 1,
        pagina: 1,
        tamanhoPagina: 25,
      },
      [`/pedidos/${ORDER_ID}`]: order,
    };

    if (request.method() === "OPTIONS") {
      await route.fulfill({ status: 204, headers });
    } else if (request.method() === "POST" && pathname === "/substituicoes") {
      await route.fulfill({
        status: 409,
        headers,
        json: { status: 409, codigo: "SUBSTITUICAO_SOBREPOSTA" },
      });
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
  // A dialog still fading in fails the contrast check intermittently.
  await page.waitForFunction(() => document.getAnimations().length === 0);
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
    test.describe(`vacation substitutes, ${viewport.name}, ${colorScheme}`, () => {
      test.use({
        viewport: { width: viewport.width, height: viewport.height },
        colorScheme,
      });

      test("manages substitutions", async ({ page }) => {
        await simulateApi(page, manager);
        await page.goto("/substituicoes");

        await expect(
          page.getByText("Em vigor").filter({ visible: true }),
        ).toBeVisible();
        await expect(
          page.getByText("Sem efeito").filter({ visible: true }),
        ).toBeVisible();
        await expect(
          page
            .getByText("O acesso de Patrícia foi desativado.")
            .filter({ visible: true }),
        ).toBeVisible();
        // A substitution without effect can still be ended.
        await expect(
          page.getByRole("button", {
            name: "Encerrar a substituição de Juliana por Patrícia",
          }),
        ).toBeVisible();
        await expectAccessiblePage(page);

        await page
          .getByRole("button", {
            name: "Encerrar a substituição de Patrícia por Juliana",
          })
          .click();
        const confirm = page.getByRole("button", {
          name: "Confirmar encerramento",
        });
        await expect(confirm).toBeVisible();
        await expectAccessiblePage(page);
        await page.getByRole("button", { name: "Cancelar" }).click();
        await expect(confirm).toBeHidden();

        await page.getByRole("button", { name: "Indicar substituto" }).click();
        const dialog = page.getByRole("dialog");
        await dialog.getByLabel("Vendedor").selectOption(patricia.id);
        await dialog.getByLabel("Substituto").selectOption(juliana.id);
        await dialog.getByLabel("Início").fill("2026-12-10");
        await dialog.getByLabel("Fim").fill("2026-12-11");
        await dialog
          .getByRole("button", { name: "Indicar substituto" })
          .click();
        await expect(
          dialog.getByText(/já tem uma substituição nesse período/),
        ).toBeVisible();
        await expectAccessiblePage(page);
      });

      test("shows the substitute what they cover", async ({ page }) => {
        await simulateApi(page, substitute);

        await page.goto("/clientes");
        await expect(page.getByText(NOTICE)).toBeVisible();
        await expect(
          page.getByText(LABEL, { exact: true }).filter({ visible: true }),
        ).toBeVisible();
        await expectAccessiblePage(page);

        await page.goto("/pedidos");
        await expect(
          page.getByText(LABEL, { exact: true }).filter({ visible: true }),
        ).toBeVisible();
        await expectAccessiblePage(page);

        await page.goto(`/pedidos/${ORDER_ID}`);
        await expect(page.getByText(LABEL, { exact: true })).toBeVisible();
        await expectAccessiblePage(page);
      });
    });
  }
}
