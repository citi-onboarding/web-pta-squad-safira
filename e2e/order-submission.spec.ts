import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page, Route } from "@playwright/test";

// FRONT-05: sending an order in a real browser, at desktop and phone widths.
// The API is simulated in the page with the shapes of the BACK-08 contract
// (POST /pedidos/{id}/enviar, PR #37 of backend-pta-squad-safira) and of
// BACK-06 and BACK-07 for the order.

const API = "http://localhost:3001";

const SESSION = {
  id: "3f1c2a4e-8b7d-4c6a-9e2f-1a2b3c4d5e6f",
  nome: "Patrícia Lins",
  papel: "VENDEDOR",
};

const CLIENTE_ID = "0f8b3c2a-1d4e-4f5a-8b9c-0d1e2f3a4b5c";
const ORDER_ID = "5c3d2e1f-0a9b-4c8d-8e7f-6a5b4c3d0012";

type Status = "RASCUNHO" | "ENVIADO_AO_ERP" | "ERRO_DE_ENVIO";

function orderWith(status: Status) {
  return {
    id: ORDER_ID,
    numero: 12,
    status,
    cliente: {
      id: CLIENTE_ID,
      codigoErp: "C9001",
      razaoSocial: "Construtora Exemplo Ltda",
      status: "ATIVO",
      contratoVencidoEm: null,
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
    numeroErp: status === "ENVIADO_AO_ERP" ? "P-1001" : null,
    credito: {
      limiteCreditoCentavos: 2_000_000,
      emAbertoCentavos: 500_000,
      vencidoCentavos: 300_000,
      pedidosNaoFaturadosCentavos: 0,
      limiteDisponivelCentavos: 1_200_000,
    },
    disponivelAposPedidoCentavos: 1_142_020,
    historico: [
      {
        de: null,
        para: "RASCUNHO",
        usuario: { id: SESSION.id, nome: SESSION.nome },
        motivo: null,
        em: "2026-12-03T12:00:00.000Z",
      },
    ],
    criadoEm: "2026-12-03T12:00:00.000Z",
    atualizadoEm: "2026-12-03T12:05:00.000Z",
  };
}

// `answers` are the submissions in turn: "sent" or "send-error". The order
// the page reads follows the latest submission.
async function simulateApi(page: Page, answers: ("sent" | "send-error")[]) {
  let status: Status = "RASCUNHO";
  const submissions: unknown[] = [];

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
          ultimaSincronizacaoOk: "2026-12-03T11:00:00.000Z",
          ultimoResultado: "SUCESSO",
        },
      });
      return;
    }
    if (url.pathname === `/pedidos/${ORDER_ID}/enviar`) {
      submissions.push(request.postDataJSON());
      const answer = answers[submissions.length - 1] ?? "sent";
      if (answer === "sent") {
        status = "ENVIADO_AO_ERP";
        await route.fulfill({ status: 200, headers, json: orderWith(status) });
      } else {
        status = "ERRO_DE_ENVIO";
        await route.fulfill({
          status: 502,
          headers,
          json: {
            type: "https://distrilux.dev/problems/order-submission-failed",
            title: "Bad Gateway",
            status: 502,
            detail: "The order submission could not be completed.",
            instance: `/pedidos/${ORDER_ID}/enviar`,
            requestId: "e2e",
            codigo: "ERRO_DE_ENVIO",
          },
        });
      }
      return;
    }
    if (url.pathname === `/pedidos/${ORDER_ID}`) {
      await route.fulfill({ status: 200, headers, json: orderWith(status) });
      return;
    }

    await route.fulfill({
      status: 404,
      headers,
      json: { title: "Not Found", status: 404, detail: "Not found." },
    });
  });

  return submissions;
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

for (const viewport of VIEWPORTS) {
  test.describe(`order submission, ${viewport.name}`, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } });

    // "Pronto quando" of FRONT-05, with the API simulated: the send ends on
    // the order page with the ERP number.
    test("sends the order and lands on its page with the ERP number", async ({
      page,
    }) => {
      const submissions = await simulateApi(page, ["sent"]);
      await page.goto(`/pedidos/${ORDER_ID}/editar`);

      const send =
        viewport.name === "phone"
          ? page.getByRole("button", { name: "Enviar", exact: true })
          : page.getByRole("button", { name: "Enviar ao ERP" });
      await send.click();

      await expect(page).toHaveURL(new RegExp(`/pedidos/${ORDER_ID}$`));
      await expect(
        page.getByText("Pedido enviado ao ERP: nº P-1001"),
      ).toBeVisible();
      await expect(
        page.getByRole("heading", { level: 1, name: "Pedido #12" }),
      ).toBeVisible();
      await expect(page.getByText("Nº no ERP: P-1001")).toBeVisible();
      expect(submissions).toEqual([{ totalConfirmadoCentavos: 57_980 }]);
      await expectNoHorizontalScroll(page);
      await expectNoAccessibilityViolations(page);
    });

    test("explains a send error and sends again with Tentar de novo", async ({
      page,
    }) => {
      const submissions = await simulateApi(page, ["send-error", "sent"]);
      await page.goto(`/pedidos/${ORDER_ID}/editar`);

      const send =
        viewport.name === "phone"
          ? page.getByRole("button", { name: "Enviar", exact: true })
          : page.getByRole("button", { name: "Enviar ao ERP" });
      await send.click();

      await expect(
        page.getByText(
          "Erro de envio. O ERP não confirmou o pedido. Use “Tentar de novo” em instantes.",
        ),
      ).toBeVisible();
      await expect(
        page.getByText(
          "Tentar de novo confere no ERP antes de enviar e usa a mesma chave: não duplica.",
        ),
      ).toBeVisible();
      await expectNoHorizontalScroll(page);
      await expectNoAccessibilityViolations(page);

      await page.getByRole("button", { name: "Tentar de novo" }).click();

      await expect(page).toHaveURL(new RegExp(`/pedidos/${ORDER_ID}$`));
      await expect(
        page.getByText("Pedido enviado ao ERP: nº P-1001"),
      ).toBeVisible();
      expect(submissions).toEqual([
        { totalConfirmadoCentavos: 57_980 },
        { totalConfirmadoCentavos: 57_980 },
      ]);
    });
  });
}
