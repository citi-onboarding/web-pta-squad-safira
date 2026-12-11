import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page, Route } from "@playwright/test";

// IA-04 (S3T16, US-020): the manager checks the agent's contract proposal
// beside the PDF and registers it. The API is simulated in the page with the
// shape of TriageContract (backend change add-contract-proposal).

const API = "http://localhost:3001";

const MANAGER = {
  id: "3f1c2a4e-8b7d-4c6a-9e2f-1a2b3c4d5e6f",
  nome: "Fernanda Cavalcanti",
  papel: "GERENTE",
} as const;

const TRIAGE_ID = "50000000-0000-4000-8000-000000000009";

const C9002 = {
  id: "20000000-0000-4000-8000-000000000002",
  codigoErp: "C9002",
  razaoSocial: "Construtora Escarpa S.A.",
};

const PDF = Buffer.from("%PDF-1.7\n%%EOF\n");

const CONTRACT_TRIAGE = {
  id: TRIAGE_ID,
  arquivo: "contrato-escarpa.pdf",
  enviadoEm: "2026-12-09T13:00:00.000Z",
  identificacao: "CNPJ",
  cnpjNoDocumento: "55666777000122",
  nomeNoDocumento: "Construtora Escarpa S.A.",
  cliente: {
    ...C9002,
    cnpj: "55666777000122",
    cidade: "Recife",
    uf: "PE",
    codigoVendedor: "V01",
    status: "ATIVO",
    naCarteira: true,
  },
  candidatos: [],
  observacoes: [],
  alertas: [],
  passos: [
    {
      acao: "LOOK_UP_CONTRACT",
      detalhe: "A consulta do contrato pelo número encontrou 0 contratos.",
    },
  ],
  pedido: null,
  contrato: {
    numero: "CT-2026-014",
    cliente: C9002,
    inicio: "2026-01-15",
    fim: "2027-01-14",
    fimCalculadoPelaVigencia: true,
    avisoPrevioDias: 30,
    renovacaoAutomatica: true,
    prazoPagamentoDias: null,
    prazoPagamentoNoDocumento: "30/60/90 dias",
    volumeMinimoCentavos: null,
    temAditivo: true,
    antecedenciaAvisoDias: 30,
    dataLimiteAviso: "2026-12-15",
    trechos: {
      fim: "vigência de 12 meses a partir da assinatura",
      avisoPrevio: "aviso prévio de 30 dias",
      renovacao: null,
      prazoPagamento: "pagamento em 30/60/90 dias",
      volumeMinimo: null,
    },
    alertas: [
      {
        categoria: "PRAZO_DE_PAGAMENTO_A_CONFERIR",
        detalhe:
          'Confira o prazo de pagamento: o contrato diz "30/60/90 dias".',
      },
    ],
  },
  situacao: "AGUARDANDO_CONFIRMACAO",
  tipo: "CONTRATO",
  motivo: "O documento é um contrato de fornecimento com vigência.",
};

const SAVED = {
  id: "30000000-0000-4000-8000-000000000009",
  numero: "CT-2026-014",
  cliente: C9002,
  inicio: "2026-01-15",
  fim: "2027-01-14",
  avisoPrevioDias: 30,
  antecedenciaAvisoDias: 30,
  renovacaoAutomatica: true,
  temAditivo: true,
  dataLimiteAviso: "2026-12-15",
  situacao: "AVISAR",
  diasAteDataLimite: 6,
  avisoTratadoEm: null,
  avisoTratadoPorNome: null,
  prazoPagamentoDias: null,
  volumeMinimoCentavos: null,
  arquivo: "contrato-escarpa.pdf",
  documentoId: TRIAGE_ID,
  criadoEm: "2026-12-09T13:10:00.000Z",
};

async function simulateApi(page: Page, sent: unknown[]) {
  await page.route(`${API}/**`, async (route: Route) => {
    const request = route.request();
    const url = new URL(request.url());
    const headers = {
      "Access-Control-Allow-Origin": request.headers()["origin"] ?? "*",
      "Access-Control-Allow-Credentials": "true",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Accept",
      "Access-Control-Expose-Headers": "Date",
      Date: "Wed, 09 Dec 2026 13:00:00 GMT",
    };
    const reply = (json: unknown, status = 200) =>
      route.fulfill({ status, headers, json });

    if (request.method() === "OPTIONS") {
      await route.fulfill({ status: 204, headers });
      return;
    }
    const path = url.pathname;
    if (path === "/auth/me") {
      await reply(MANAGER);
    } else if (path === "/sync/status") {
      await reply({
        ultimaSincronizacaoOk: "2026-12-09T12:00:00.000Z",
        ultimoResultado: "SUCESSO",
      });
    } else if (path === `/triagem/${TRIAGE_ID}`) {
      await reply(CONTRACT_TRIAGE);
    } else if (path === `/triagem/${TRIAGE_ID}/arquivo`) {
      await route.fulfill({
        status: 200,
        headers: { ...headers, "Content-Type": "application/pdf" },
        body: PDF,
      });
    } else if (path === "/clientes") {
      await reply({ itens: [], total: 0, pagina: 1, tamanhoPagina: 20 });
    } else if (path === "/contratos" && request.method() === "POST") {
      sent.push(request.postDataJSON());
      await reply(SAVED, 201);
    } else if (path === "/contratos") {
      await reply({
        contratos: [],
        resumo: { emDia: 0, avisar: 0, prazoDeAvisoVencido: 0, vencido: 0 },
      });
    } else if (path === "/avisos") {
      await reply({ contratos: [], pedidos: [] });
    } else {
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
    // The browser's own PDF viewer inside the frame is not the portal's.
    .exclude("iframe")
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
    test.describe(`contract proposal, ${viewport.name}, ${theme} theme`, () => {
      test.use({
        viewport: { width: viewport.width, height: viewport.height },
        colorScheme: theme,
      });

      test("the proposal and its review are accessible and fit the width", async ({
        page,
      }) => {
        await simulateApi(page, []);
        await page.goto(`/triagem/${TRIAGE_ID}`);

        await expect(
          page.getByText(
            'Confira o prazo de pagamento: o contrato diz "30/60/90 dias".',
          ),
        ).toBeVisible();
        await expectNoHorizontalScroll(page);
        await expectNoAccessibilityViolations(page);

        await page.getByRole("button", { name: "Conferir o cadastro" }).click();
        await expect(
          page.getByRole("textbox", { name: "Número do contrato" }),
        ).toHaveValue("CT-2026-014");
        await expectNoHorizontalScroll(page);
        await expectNoAccessibilityViolations(page);
      });
    });
  }
}

test.describe("contract proposal, manager flow", () => {
  test("Fernanda checks the proposal and registers the contract", async ({
    page,
  }) => {
    const sent: unknown[] = [];
    await simulateApi(page, sent);
    await page.goto(`/triagem/${TRIAGE_ID}`);

    await expect(
      page.getByText(
        "Este contrato tem termo aditivo. Valem a vigência e as condições do aditivo mais recente.",
      ),
    ).toBeVisible();
    await page.getByRole("button", { name: "Conferir o cadastro" }).click();

    await expect(
      page.getByRole("textbox", { name: "Fim da vigência" }),
    ).toHaveValue("14/01/2027");
    await expect(
      page.getByText(
        "Do contrato: vigência de 12 meses a partir da assinatura",
      ),
    ).toBeVisible();
    // The payment term the agent could not normalize is typed by her.
    await page
      .getByRole("textbox", { name: "Prazo de pagamento (dias)" })
      .fill("30");
    await page
      .getByRole("button", { name: "Confirmar e salvar contrato" })
      .click();

    await expect(page).toHaveURL(/\/contratos$/);
    expect(sent).toEqual([
      expect.objectContaining({
        numero: "CT-2026-014",
        clienteId: C9002.id,
        prazoPagamentoDias: 30,
        documentoId: TRIAGE_ID,
        arquivo: "contrato-escarpa.pdf",
      }),
    ]);
  });
});
