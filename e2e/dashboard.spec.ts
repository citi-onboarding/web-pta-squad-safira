import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page, Route } from "@playwright/test";

const API = "http://localhost:3001";
const DELTA_ID = "0f8b3c2a-1d4e-4f5a-8b9c-0d1e2f3a4b5c";

const USERS = {
  GERENTE: {
    id: "3f1c2a4e-8b7d-4c6a-9e2f-1a2b3c4d5e6f",
    nome: "Fernanda Cavalcanti",
    papel: "GERENTE",
  },
  FINANCEIRO: {
    id: "4a2d3b5f-9c8e-4d7b-8f3a-2b3c4d5e6f7a",
    nome: "Sérgio Barros",
    papel: "FINANCEIRO",
  },
} as const;

function week(inicio: string, fim: string) {
  return {
    semana: { inicio, fim },
    vendasCentavos: 41_234_500,
    semanaAnterior: {
      inicio: "2026-11-30",
      fim: "2026-12-06",
      vendasCentavos: 38_000_000,
    },
    variacaoPercentual: 8.5,
    porVendedor: [
      {
        codigoVendedor: "Patrícia Lins",
        vendedorNome: "Patrícia Lins",
        vendasCentavos: 25_000_000,
      },
      {
        codigoVendedor: "Carlos Souza",
        vendedorNome: null,
        vendasCentavos: 16_234_500,
      },
    ],
    porUf: [
      { uf: "PE", vendasCentavos: 30_000_000 },
      { uf: "PB", vendasCentavos: 11_234_500 },
    ],
    clientesEmAtraso: { quantidade: 2, vencidoCentavos: 80_000 },
    clientesEmRisco: {
      alto: 2,
      medio: 3,
      calculadoEm: "2026-12-07T09:00:00.000Z",
    },
    ultimaSincronizacao: { titulosEm: "2026-12-08T13:00:00.000Z" },
  };
}

const overdue = {
  itens: [
    {
      cliente: {
        id: DELTA_ID,
        codigoErp: "C9104",
        razaoSocial: "Delta Construções Ltda",
      },
      codigoVendedor: "Carlos Souza",
      vendedorNome: null,
      vencidoCentavos: 50_000,
      maiorAtrasoDias: 30,
    },
    {
      cliente: {
        id: "1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d",
        codigoErp: "C9101",
        razaoSocial: "Alfa Materiais Ltda",
      },
      codigoVendedor: "Patrícia Lins",
      vendedorNome: "Patrícia Lins",
      vencidoCentavos: 30_000,
      maiorAtrasoDias: 1,
    },
  ],
};

const contractBase = {
  inicio: "2025-12-01",
  fim: "2027-01-31",
  avisoPrevioDias: 60,
  antecedenciaAvisoDias: 30,
  renovacaoAutomatica: true,
  temAditivo: false,
  avisoTratadoEm: null,
  avisoTratadoPorNome: null,
};

const contracts = {
  contratos: [
    {
      ...contractBase,
      id: "019a0000-0000-7000-8000-000000000201",
      numero: "CT-2026-014",
      cliente: overdue.itens[1]?.cliente,
      dataLimiteAviso: "2026-12-02",
      situacao: "PRAZO_DE_AVISO_VENCIDO",
      diasAteDataLimite: -6,
    },
    {
      ...contractBase,
      id: "019a0000-0000-7000-8000-000000000202",
      numero: "CT-2026-020",
      cliente: overdue.itens[0]?.cliente,
      dataLimiteAviso: "2026-12-20",
      situacao: "AVISAR",
      diasAteDataLimite: 12,
    },
  ],
  resumo: { emDia: 0, avisar: 1, prazoDeAvisoVencido: 1, vencido: 0 },
};

const waitingOrder = {
  id: "019a0000-0000-7000-8000-000000000301",
  numero: 1042,
  cliente: overdue.itens[0]?.cliente,
  vendedor: {
    id: "3f1c2a4e-8b7d-4c6a-9e2f-1a2b3c4d5e6f",
    nome: "Patrícia Lins",
  },
  totalCentavos: 123_456,
  aguardandoDesde: "2026-12-04T18:00:00.000Z",
};

const profile = {
  id: DELTA_ID,
  codigoErp: "C9104",
  razaoSocial: "Delta Construções Ltda",
  cnpj: "11222333910400",
  cidade: "Recife",
  uf: "PE",
  segmento: "Construtora",
  status: "ATIVO",
  codigoVendedor: "Carlos Souza",
  vendedorNome: null,
  credito: {
    limiteCreditoCentavos: 2_000_000,
    emAbertoCentavos: 500_000,
    vencidoCentavos: 50_000,
    pedidosNaoFaturadosCentavos: 0,
    limiteDisponivelCentavos: 1_450_000,
  },
  titulosVencidos: [
    {
      numero: "NF-1201",
      parcela: 1,
      valorCentavos: 50_000,
      vencimento: "2026-11-08",
      diasEmAtraso: 30,
    },
  ],
  ultimoPedidoEm: null,
  risco: null,
  ultimaSincronizacao: {
    clientesEm: "2026-12-08T13:00:00.000Z",
    titulosEm: "2026-12-08T13:00:00.000Z",
  },
};

async function simulateApi(page: Page, role: keyof typeof USERS) {
  const handled = new Set<string>();
  await page.route(`${API}/**`, async (route: Route) => {
    const request = route.request();
    const url = new URL(request.url());
    const headers = {
      "Access-Control-Allow-Origin": request.headers()["origin"] ?? "*",
      "Access-Control-Allow-Credentials": "true",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Accept",
      "Access-Control-Expose-Headers": "Date",
      Date: "Tue, 08 Dec 2026 15:00:00 GMT",
    };
    const reply = (json: unknown, status = 200) =>
      route.fulfill({ status, headers, json });

    if (request.method() === "OPTIONS") {
      await route.fulfill({ status: 204, headers });
      return;
    }
    switch (url.pathname) {
      case "/auth/me":
        await reply(USERS[role]);
        return;
      case "/sync/status":
        await reply({
          ultimaSincronizacaoOk: "2026-12-08T13:00:00.000Z",
          ultimoResultado: "SUCESSO",
        });
        return;
      case "/painel/semana":
        await reply(
          url.searchParams.get("data")
            ? week("2026-11-23", "2026-11-29")
            : week("2026-12-07", "2026-12-13"),
        );
        return;
      case "/painel/clientes-em-atraso": {
        const vendedor = url.searchParams.get("vendedor");
        await reply({
          itens: overdue.itens.filter(
            (item) => !vendedor || item.codigoVendedor === vendedor,
          ),
        });
        return;
      }
      case "/contratos":
        await reply(contracts);
        return;
      case "/avisos":
        await reply({
          contratos: contracts.contratos.filter(
            (contract) => !handled.has(contract.id),
          ),
          pedidos: [waitingOrder],
        });
        return;
      case `/clientes/${DELTA_ID}`:
        await reply(profile);
        return;
      default: {
        const handledMatch = /^\/contratos\/([^/]+)\/aviso-tratado$/.exec(
          url.pathname,
        );
        if (request.method() === "POST" && handledMatch?.[1]) {
          handled.add(handledMatch[1]);
          await reply({ id: handledMatch[1] });
          return;
        }
        await reply(
          { title: "Not Found", status: 404, detail: "Not found." },
          404,
        );
      }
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
    test.describe(`sales dashboard, ${viewport.name}, ${theme} theme`, () => {
      test.use({
        viewport: { width: viewport.width, height: viewport.height },
        colorScheme: theme,
      });

      test("the week is accessible and fits the width", async ({ page }) => {
        await simulateApi(page, "GERENTE");
        await page.goto("/painel");

        await expect(
          page.getByRole("heading", { level: 1, name: "Painel do comercial" }),
        ).toBeVisible();
        await expect(page.getByText("▲ 8,5% · R$ 32.345,00")).toBeVisible();
        await expect(
          page.getByRole("heading", { name: "3 avisos pedem ação" }),
        ).toBeVisible();
        await expectNoHorizontalScroll(page);
        await expectNoAccessibilityViolations(page);
      });

      test("marking a notice as handled is accessible", async ({ page }) => {
        await simulateApi(page, "GERENTE");
        await page.goto("/painel");
        const notices = page.getByRole("region", { name: "Avisos" });

        await notices
          .getByRole("button", { name: /Marcar como tratado/ })
          .first()
          .click();
        await expect(
          notices.getByText(
            "Marcar o aviso do contrato CT-2026-014 como tratado?",
          ),
        ).toBeVisible();
        await expectNoAccessibilityViolations(page);
        await notices.getByRole("button", { name: "Confirmar" }).click();

        await expect(
          notices.getByRole("heading", { name: "2 avisos pedem ação" }),
        ).toBeVisible();
        await expect(notices.getByText(/CT-2026-014/)).toHaveCount(0);
        await expect(
          notices.getByText("Aguardando financeiro há mais de 1 dia útil"),
        ).toBeVisible();
        await expectNoHorizontalScroll(page);
        await expectNoAccessibilityViolations(page);
      });

      test("the overdue list with a client's receivables is accessible", async ({
        page,
      }) => {
        await simulateApi(page, "GERENTE");
        await page.goto("/painel?aba=atraso");

        await page
          .getByRole("button", { name: "Delta Construções Ltda" })
          .filter({ visible: true })
          .click();
        await expect(
          page.getByText("NF-1201/1").filter({ visible: true }),
        ).toBeVisible();
        await expectNoHorizontalScroll(page);
        await expectNoAccessibilityViolations(page);
      });
    });
  }
}

test.describe("sales dashboard, manager flow", () => {
  test("goes back a week, filters the overdue list and opens a client", async ({
    page,
  }) => {
    await simulateApi(page, "GERENTE");
    await page.goto("/painel");

    await page.getByRole("button", { name: "Semana anterior" }).click();
    await expect(page).toHaveURL(/data=2026-11-30/);
    await expect(
      page.getByRole("heading", { name: "Semana de 23/11 a 29/11" }),
    ).toBeVisible();

    await page.getByRole("tab", { name: "Clientes em atraso" }).click();
    await page
      .getByRole("combobox", { name: "Vendedor" })
      .selectOption({ label: "Patrícia Lins" });
    await expect(page).toHaveURL(/vendedor=Patr%C3%ADcia\+Lins/);
    await expect(
      page
        .getByRole("table", { name: "Clientes em atraso" })
        .getByRole("button", { name: "Delta Construções Ltda" }),
    ).toHaveCount(0);
  });

  test("opens the clients at risk from the high-risk card", async ({
    page,
  }) => {
    await simulateApi(page, "GERENTE");
    await page.goto("/painel");

    await page
      .getByRole("region", { name: "Clientes em risco alto" })
      .getByRole("link", { name: "Ver lista" })
      .click();

    await expect(page).toHaveURL(/\/clientes-em-risco$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Clientes em risco" }),
    ).toBeVisible();
  });
});

test.describe("sales dashboard, finance", () => {
  test("finance opens the dashboard from the menu, without notices", async ({
    page,
  }) => {
    await simulateApi(page, "FINANCEIRO");
    await page.goto("/fila");

    await page
      .getByRole("navigation")
      .getByRole("link", { name: "Painel do comercial" })
      .click();

    await expect(
      page.getByRole("heading", { level: 1, name: "Painel do comercial" }),
    ).toBeVisible();
    await expect(page.getByText("Vendas da semana").first()).toBeVisible();
    await expect(page.getByText("avisos pedem ação")).toHaveCount(0);
  });
});
