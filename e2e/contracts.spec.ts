import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page, Route } from "@playwright/test";

const API = "http://localhost:3001";

const MANAGER = {
  id: "3f1c2a4e-8b7d-4c6a-9e2f-1a2b3c4d5e6f",
  nome: "Fernanda Cavalcanti",
  papel: "GERENTE",
} as const;

const C9001 = {
  id: "20000000-0000-4000-8000-000000000001",
  codigoErp: "C9001",
  razaoSocial: "Comercial Jaçanã Ltda",
};

const C9002 = {
  id: "20000000-0000-4000-8000-000000000002",
  codigoErp: "C9002",
  razaoSocial: "Construtora Escarpa S.A.",
};

function contract(
  index: number,
  overrides: Record<string, unknown>,
): Record<string, unknown> {
  return {
    id: `30000000-0000-4000-8000-00000000000${String(index)}`,
    numero: `CT-SEED-0${String(index)}`,
    cliente: C9002,
    avisoPrevioDias: 30,
    antecedenciaAvisoDias: 30,
    renovacaoAutomatica: false,
    temAditivo: false,
    avisoTratadoEm: null,
    avisoTratadoPorNome: null,
    ...overrides,
  };
}

// The S3T01 seed seen on 09/12/2026, in the server's order: notice period of
// 30 days, ends 10 days ago and 25, 40, and 90 days ahead.
const contracts = {
  contratos: [
    contract(4, {
      cliente: C9001,
      inicio: "2025-11-29",
      fim: "2026-11-29",
      dataLimiteAviso: "2026-10-30",
      situacao: "VENCIDO",
      diasAteDataLimite: -40,
    }),
    contract(3, {
      inicio: "2026-01-03",
      fim: "2027-01-03",
      dataLimiteAviso: "2026-12-04",
      situacao: "PRAZO_DE_AVISO_VENCIDO",
      diasAteDataLimite: -5,
      temAditivo: true,
      // E03: a notice already handled.
      avisoTratadoEm: "2026-12-08T13:00:00.000Z",
      avisoTratadoPorNome: "Fernanda Cavalcanti",
    }),
    contract(2, {
      inicio: "2026-01-18",
      fim: "2027-01-18",
      dataLimiteAviso: "2026-12-19",
      situacao: "AVISAR",
      diasAteDataLimite: 10,
      renovacaoAutomatica: true,
      antecedenciaAvisoDias: 60,
    }),
    contract(1, {
      inicio: "2026-03-09",
      fim: "2027-03-09",
      dataLimiteAviso: "2027-02-07",
      situacao: "EM_DIA",
      diasAteDataLimite: 60,
    }),
  ],
  resumo: { emDia: 1, avisar: 1, prazoDeAvisoVencido: 1, vencido: 1 },
};

async function simulateApi(page: Page) {
  await page.route(`${API}/**`, async (route: Route) => {
    const request = route.request();
    const url = new URL(request.url());
    const headers = {
      "Access-Control-Allow-Origin": request.headers()["origin"] ?? "*",
      "Access-Control-Allow-Credentials": "true",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Accept",
      "Access-Control-Expose-Headers": "Date",
      Date: "Wed, 09 Dec 2026 12:00:00 GMT",
    };
    const reply = (json: unknown, status = 200) =>
      route.fulfill({ status, headers, json });

    if (request.method() === "OPTIONS") {
      await route.fulfill({ status: 204, headers });
      return;
    }
    switch (url.pathname) {
      case "/auth/me":
        await reply(MANAGER);
        return;
      case "/sync/status":
        await reply({
          ultimaSincronizacaoOk: "2026-12-09T11:00:00.000Z",
          ultimoResultado: "SUCESSO",
        });
        return;
      case "/contratos":
        await reply(contracts);
        return;
      case "/avisos":
        await reply({ contratos: [], pedidos: [] });
        return;
      default:
        await reply(
          { title: "Not Found", status: 404, detail: "Not found." },
          404,
        );
    }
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
    test.describe(`contracts, ${viewport.name}, ${theme} theme`, () => {
      test.use({
        viewport: { width: viewport.width, height: viewport.height },
        colorScheme: theme,
      });

      test("the list with every status is accessible and fits the width", async ({
        page,
      }) => {
        await simulateApi(page);
        await page.goto("/contratos");

        await expect(
          page.getByRole("heading", {
            level: 1,
            name: "Contratos de fornecimento",
          }),
        ).toBeVisible();
        for (const status of [
          "Vencido",
          "Prazo de aviso vencido",
          "Avisar até 19/12/2026",
          "Em dia",
        ]) {
          await expect(
            page.getByText(status, { exact: true }).filter({ visible: true }),
          ).toBeVisible();
        }
        await expect(
          page
            .getByText("Contrato vencido: o cliente fica bloqueado no ERP.")
            .filter({ visible: true }),
        ).toBeVisible();
        await expect(
          page
            .getByRole("region", { name: "Avisos tratados" })
            .getByText(
              "Contrato CT-SEED-03: tratado por Fernanda Cavalcanti em 08/12/2026",
            ),
        ).toBeVisible();
        await expectNoHorizontalScroll(page);
        await expectNoAccessibilityViolations(page);
      });

      test("the filter by Avisar keeps the address and stays accessible", async ({
        page,
      }) => {
        await simulateApi(page);
        await page.goto("/contratos");

        await page
          .getByRole("combobox", { name: "Situação" })
          .selectOption({ label: "Avisar (1)" });

        await expect(page).toHaveURL(/situacao=AVISAR/);
        await expect(
          page.getByText("CT-SEED-02").filter({ visible: true }),
        ).toBeVisible();
        await expect(
          page.getByText("CT-SEED-01").filter({ visible: true }),
        ).toHaveCount(0);
        await expectNoHorizontalScroll(page);
        await expectNoAccessibilityViolations(page);
      });
    });
  }
}

test.describe("contracts, manager flow", () => {
  test("opens the contracts from the menu and goes to the triage", async ({
    page,
  }) => {
    await simulateApi(page);
    await page.goto("/clientes");

    await page
      .getByRole("navigation")
      .getByRole("link", { name: "Contratos e avisos" })
      .click();
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "Contratos de fornecimento",
      }),
    ).toBeVisible();

    await page
      .getByRole("link", { name: "+ Cadastrar contrato pela triagem" })
      .click();
    await expect(page).toHaveURL(/\/triagem$/);
  });
});
