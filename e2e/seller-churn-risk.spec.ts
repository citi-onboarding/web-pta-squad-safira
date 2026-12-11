import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page, Route } from "@playwright/test";

// E02 (US-028): the high-risk clients of the salesperson's own portfolio on
// their initial page, /clientes, in a real browser, in both themes, at
// desktop and phone widths. The API is simulated in the page with the shapes
// of the S3T05 contract (openapi.json of backend-pta-squad-safira, PR #48,
// commit 948f349), with the DistriLux answer to question 20 (PR #62, commit
// 94ac0d0): the salesperson records the contact attempt.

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
  prazoContato: "2026-12-09",
  contatoAtrasado: false,
};

// `withHighRisk` false answers a calculation with only a medium-band client.
async function simulateApi(page: Page, withHighRisk = true) {
  let contact: Record<string, string> | null = null;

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
          itens: withHighRisk
            ? [{ ...high, contato: contact }, onTime]
            : [
                {
                  ...onTime,
                  faixa: "MEDIO",
                  prazoContato: null,
                  contatoAtrasado: false,
                },
              ],
        },
      });
      return;
    }

    if (url.pathname === `/clientes-em-risco/${high.riscoId}/contato`) {
      const body = request.postDataJSON() as Record<string, string>;
      // 10:30 of 08/12/2026 in Recife.
      contact = {
        em: "2026-12-08T13:30:00.000Z",
        porNome: SELLER.nome,
        ...body,
      };
      await route.fulfill({
        status: 200,
        headers,
        json: { ...high, contato: contact, contatoAtrasado: false },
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
        // One line per client: the reason stays on a wide screen and leaves
        // the line on a phone (PM, 11/12).
        const reason = late.getByText("Está há 75 dias sem comprar.");
        if (viewport.width >= 640) {
          await expect(reason).toBeVisible();
          const [line] = await late.evaluateAll((items) =>
            items.map((item) => item.getBoundingClientRect().height),
          );
          expect(line).toBeLessThan(56);
        } else {
          await expect(reason).toBeHidden();
        }
        await expect(late.getByText("Contato atrasado")).toBeVisible();
        const later = block
          .getByRole("listitem")
          .filter({ hasText: "Zeta Instalações" });
        await expect(later.getByText("Contato até 09/12/2026")).toBeVisible();
        await expect(
          block.getByRole("link", { name: "Ver todos os clientes em risco" }),
        ).toBeVisible();
        await expectNoHorizontalScroll(page);
        await expectNoAccessibilityViolations(page);
      });

      test("the salesperson records the contact from the block", async ({
        page,
      }) => {
        await simulateApi(page);
        await page.goto("/clientes");

        const block = page.getByRole("region", { name: "Clientes em risco" });
        await block
          .getByRole("button", {
            name: "Registrar contato com Construtora Exemplo Ltda",
          })
          .click();
        const dialog = page.getByRole("dialog", { name: "Registrar contato" });
        await dialog
          .getByRole("combobox", { name: "Resultado" })
          .selectOption({ label: "Cliente perdido" });
        await dialog
          .getByRole("textbox", { name: "Próxima ação" })
          .fill("Fechou com outro distribuidor.");
        await waitForAnimations(page);
        await expectNoAccessibilityViolations(page);
        await dialog.getByRole("button", { name: "Registrar contato" }).click();

        const recorded = block.getByText(
          "Contato em 08/12/2026: Cliente perdido",
        );
        await expect(recorded).toBeVisible();
        await expect(recorded).toBeFocused();
        await expect(
          block.getByText("Contato com Construtora Exemplo Ltda registrado."),
        ).toBeVisible();
        await expectNoHorizontalScroll(page);
        await waitForAnimations(page);
        await expectNoAccessibilityViolations(page);
      });
    });
  }
}

test.describe("salesperson without a high-risk client", () => {
  test("the initial page shows no block", async ({ page }) => {
    await simulateApi(page, false);
    const answered = page.waitForResponse(
      (response) => new URL(response.url()).pathname === "/clientes-em-risco",
    );
    await page.goto("/clientes");
    await answered;

    await expect(
      page
        .getByRole("link", { name: "Construtora Exemplo Ltda" })
        .filter({ visible: true })
        .first(),
    ).toBeVisible();
    await expect(
      page.getByRole("region", { name: "Clientes em risco" }),
    ).toHaveCount(0);
    await expect(
      page.getByText("Nenhum cliente da sua carteira em risco alto."),
    ).toHaveCount(0);
  });
});
