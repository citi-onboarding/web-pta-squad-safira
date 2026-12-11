import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page, Route } from "@playwright/test";

// FRONT-11: the ERP synchronization log of the administrator and the finance
// initial page, in a real browser, at desktop and phone widths and in both
// themes. The API is simulated in the page with the shapes of the BACK-04
// contract (GET /sync/registros, `SyncRunPage` in openapi.json of
// backend-pta-squad-safira, develop, commit 5d2aaef).

const API = "http://localhost:3001";

const ADMINISTRATOR = {
  id: "c4d5e6f7-a8b9-4c0d-9e1f-2a3b4c5d6e7f",
  nome: "Lucas Moura",
  papel: "ADMINISTRADOR",
};

const FINANCE = {
  id: "b1c2d3e4-f5a6-4b7c-8d9e-0f1a2b3c4d5e",
  nome: "Sérgio Barros",
  papel: "FINANCEIRO",
};

const runs = [
  {
    iniciouEm: "2026-12-08T14:00:00.000Z",
    tipo: "Incremental · clientes",
    resultado: "EM_ANDAMENTO",
    resultadoTexto: "Em andamento",
    detalhe: "Lendo clientes",
  },
  {
    iniciouEm: "2026-12-08T13:05:00.000Z",
    tipo: "Incremental · produtos",
    resultado: "SUCESSO",
    resultadoTexto: "Concluída",
    detalhe: "8 lidos · 2 alterados",
  },
  {
    iniciouEm: "2026-12-08T12:05:00.000Z",
    tipo: "Incremental · títulos",
    resultado: "PARCIAL",
    resultadoTexto: "Limite de uso atingido (429) · aguardou 60 s e continuou",
    detalhe: "40 lidos · 1 alterado",
  },
  {
    iniciouEm: "2026-12-08T11:05:00.000Z",
    tipo: "Incremental · clientes, produtos, títulos",
    resultado: "FALHA",
    resultadoTexto: "ERP fora do ar",
    detalhe: "Nova tentativa às 09:05",
  },
];

async function simulateApi(page: Page, session: object) {
  const asked: Record<string, string>[] = [];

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
      await route.fulfill({ status: 200, headers, json: session });
      return;
    }
    if (url.pathname === "/sync/status") {
      await route.fulfill({
        status: 200,
        headers,
        json: {
          ultimaSincronizacaoOk: "2026-12-08T13:05:00.000Z",
          ultimoResultado: "SUCESSO",
        },
      });
      return;
    }
    if (url.pathname === "/sync/registros") {
      const query = Object.fromEntries(url.searchParams);
      asked.push(query);
      const pagina = Number(query.pagina ?? 1);
      await route.fulfill({
        status: 200,
        headers,
        json: {
          itens: pagina === 1 ? runs : runs.slice(0, 1),
          total: 24,
          pagina,
          tamanhoPagina: 20,
        },
      });
      return;
    }
    if (url.pathname === "/clientes") {
      await route.fulfill({
        status: 200,
        headers,
        json: { itens: [], total: 0, pagina: 1, tamanhoPagina: 60 },
      });
      return;
    }

    await route.fulfill({
      status: 404,
      headers,
      json: { title: "Not Found", status: 404, detail: "Not found." },
    });
  });

  return asked;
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
    test.describe(`${viewport.name}, ${theme} theme`, () => {
      test.use({
        viewport: { width: viewport.width, height: viewport.height },
        colorScheme: theme,
      });

      test("the administrator sees the synchronization log and its pages", async ({
        page,
      }) => {
        const asked = await simulateApi(page, ADMINISTRATOR);
        await page.goto("/sync");

        await expect(
          page.getByRole("heading", {
            level: 1,
            name: "Sincronização com o ERP",
          }),
        ).toBeVisible();
        const list =
          viewport.name === "phone"
            ? page.getByRole("list", { name: "Sincronizações com o ERP" })
            : page.getByRole("table");
        await expect(list.getByText("08/12/2026 10:05")).toBeVisible();
        await expect(list.getByText("ERP fora do ar")).toBeVisible();
        await expect(
          list.getByText(
            "Limite de uso atingido (429) · aguardou 60 s e continuou",
          ),
        ).toBeVisible();
        await expectNoHorizontalScroll(page);
        await expectNoAccessibilityViolations(page);

        await page
          .getByRole("navigation", { name: "Paginação" })
          .getByRole("link", { name: "Próxima" })
          .click();
        await expect(page).toHaveURL("/sync?pagina=2");
        // Page 2 repeats a cycle of page 1, so wait for its own request and
        // for the focus on its announcement before reading the list.
        await expect.poll(() => asked.at(-1)).toEqual({ pagina: "2" });
        await expect(page.getByText("Página 2 de 2.")).toBeFocused();
        await expect(list.getByText("Lendo clientes")).toBeVisible();
      });
    });
  }
}

test("finance starts at Clientes and does not see the finance queue", async ({
  page,
}) => {
  await simulateApi(page, FINANCE);
  await page.goto("/");

  await expect(page).toHaveURL("/clientes");
  const menu = page.getByRole("navigation", { name: "Menu" });
  await expect(menu.getByRole("link")).toHaveText([
    "Clientes",
    "Clientes em risco",
    "Pedidos",
    "Painel do comercial",
  ]);

  // A saved link to the finance queue lands on the initial page (E07).
  await page.goto("/fila");
  await expect(page).toHaveURL("/clientes");
  await expect(
    page.getByRole("heading", { level: 1, name: "Clientes" }),
  ).toBeVisible();
  await expectNoAccessibilityViolations(page);
});

test("another role cannot open the synchronization log", async ({ page }) => {
  const asked = await simulateApi(page, FINANCE);
  await page.goto("/sync");

  await expect(
    page.getByText("Você não tem acesso a esta página"),
  ).toBeVisible();
  expect(asked).toEqual([]);
});
