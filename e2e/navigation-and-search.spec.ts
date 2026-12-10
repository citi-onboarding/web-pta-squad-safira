import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page, Route } from "@playwright/test";

import { portfolio } from "../src/features/customers/__tests__/portfolio-test-data";

// Change update-navigation-and-client-search in a real browser: the menu that
// stays in view, the pages of 25 clients and the search with typing
// mistakes. The API is simulated in the page like BACK-05: pages of 60 in
// company name order, with the 122 clients the system has today.

const API = "http://localhost:3001";

const SESSION = {
  id: "7a2b4c6d-1e3f-4a5b-8c7d-9e0f1a2b3c4d",
  nome: "Fernanda Cavalcanti",
  papel: "GERENTE",
};

const collator = new Intl.Collator("pt-BR", { sensitivity: "base" });
const BY_NAME = [...portfolio].sort((a, b) =>
  collator.compare(a.razaoSocial, b.razaoSocial),
);

function profileOf(client: (typeof portfolio)[number]) {
  return {
    ...client,
    segmento: "Revenda",
    contratoVencidoEm: null,
    credito: {
      limiteCreditoCentavos: 2_000_000,
      emAbertoCentavos: 500_000,
      vencidoCentavos: 0,
      pedidosNaoFaturadosCentavos: 0,
      limiteDisponivelCentavos: client.limiteDisponivelCentavos,
    },
    titulosVencidos: [],
    ultimoPedidoEm: null,
    risco: null,
    ultimaSincronizacao: {
      clientesEm: "2026-12-02T13:00:00.000Z",
      titulosEm: "2026-12-02T13:00:00.000Z",
    },
  };
}

async function simulateApi(page: Page) {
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
      await route.fulfill({ status: 200, headers, json: SESSION });
      return;
    }
    if (url.pathname === "/sync/status") {
      await route.fulfill({
        status: 200,
        headers,
        json: {
          ultimaSincronizacaoOk: "2026-12-02T13:00:00.000Z",
          ultimoResultado: "SUCESSO",
        },
      });
      return;
    }
    if (url.pathname === "/clientes") {
      const pagina = Number(url.searchParams.get("pagina") ?? "1");
      await route.fulfill({
        status: 200,
        headers,
        json: {
          itens: BY_NAME.slice((pagina - 1) * 60, pagina * 60),
          total: BY_NAME.length,
          pagina,
          tamanhoPagina: 60,
        },
      });
      return;
    }
    const client = BY_NAME.find(
      (candidate) => url.pathname === `/clientes/${candidate.id}`,
    );
    if (client) {
      await route.fulfill({ status: 200, headers, json: profileOf(client) });
      return;
    }
    await route.fulfill({ status: 404, headers, json: { status: 404 } });
  });
}

async function openList(page: Page, address = "/clientes") {
  await page.goto(address);
  // A client of the table on wider screens, of the stacked cards on the phone.
  await expect(
    page
      .getByRole("main")
      .getByRole("link", { name: /\S/ })
      .filter({ visible: true })
      .first(),
  ).toBeVisible();
}

async function scrollToEnd(page: Page) {
  await page.evaluate(() => {
    window.scrollTo(0, document.documentElement.scrollHeight);
  });
  await expect
    .poll(() => page.evaluate(() => window.scrollY))
    .toBeGreaterThan(0);
}

async function expectNoAccessibilityViolations(page: Page) {
  const accessibility = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();

  expect(accessibility.violations).toEqual([]);
}

test.describe("menu always in view, at a laptop size", () => {
  test.use({ viewport: { width: 1280, height: 720 } });

  test.beforeEach(async ({ page }) => {
    await simulateApi(page);
  });

  test("Sair and the header stay in view at the end of a long page", async ({
    page,
  }) => {
    await openList(page);
    await scrollToEnd(page);

    await expect(page.getByRole("button", { name: "Sair" })).toBeInViewport({
      ratio: 1,
    });
    await expect(page.getByRole("banner")).toBeInViewport({ ratio: 1 });
    await expect(
      page.getByRole("navigation", { name: "Menu" }).getByRole("link", {
        name: "Clientes",
        exact: true,
      }),
    ).toBeInViewport({ ratio: 1 });
  });

  test("a new page opens from its top", async ({ page }) => {
    await openList(page);
    await scrollToEnd(page);

    await page
      .getByRole("navigation", { name: "Paginação" })
      .getByRole("link", { name: "Próxima" })
      .click();

    await expect(page).toHaveURL(/pagina=2/);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  });

  test("the browser back button returns to where the person was", async ({
    page,
  }) => {
    await openList(page);
    await scrollToEnd(page);
    const left = await page.evaluate(() => window.scrollY);

    await page.getByRole("table").getByRole("link").last().click();
    await expect(page).toHaveURL(/\/clientes\/[0-9a-f-]+$/);
    await page.goBack();

    await expect(page.getByRole("table")).toBeVisible();
    await expect
      .poll(() => page.evaluate(() => Math.round(window.scrollY)))
      .toBe(Math.round(left));
  });

  test("a client profile opened from the end of the list shows from its top", async ({
    page,
  }) => {
    await openList(page);
    await scrollToEnd(page);

    await page.getByRole("table").getByRole("link").last().click();

    await expect(page).toHaveURL(/\/clientes\/[0-9a-f-]+$/);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  });

  test("browser back between pages returns to where the person was", async ({
    page,
  }) => {
    await openList(page);
    await scrollToEnd(page);
    const left = await page.evaluate(() => window.scrollY);

    await page
      .getByRole("navigation", { name: "Paginação" })
      .getByRole("link", { name: "Próxima" })
      .click();
    await expect(page).toHaveURL(/pagina=2/);
    await page.goBack();

    await expect(page).not.toHaveURL(/pagina=/);
    await expect
      .poll(() => page.evaluate(() => Math.round(window.scrollY)))
      .toBe(Math.round(left));
  });

  test("the pagination works with the keyboard", async ({ page }) => {
    await openList(page);
    const third = page
      .getByRole("navigation", { name: "Paginação" })
      .getByRole("link", { name: "Página 3" });

    // Tab from the last client of the table reaches the pagination.
    await page.getByRole("table").getByRole("link").last().focus();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await expect(third).toBeFocused();
    await page.keyboard.press("Enter");

    await expect(page).toHaveURL(/pagina=3/);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  });

  test("the focus is never hidden under the header", async ({ page }) => {
    await openList(page);
    const links = page.getByRole("table").getByRole("link");
    await links.nth(10).focus();
    // The previous row sits under the header, inside the window: the browser
    // sees it as visible and, without room for the header, would not scroll.
    await page.evaluate(() => {
      const row = document.querySelectorAll("table a")[9];
      if (row) {
        window.scrollBy(0, row.getBoundingClientRect().top - 20);
      }
    });

    await page.keyboard.press("Shift+Tab");

    const header = await page.getByRole("banner").boundingBox();
    const focused = await page.evaluate(() => {
      const element = document.activeElement;
      return element
        ? {
            top: element.getBoundingClientRect().top,
            text: element.textContent,
          }
        : null;
    });
    expect(focused?.text).toBe(BY_NAME[9]?.razaoSocial);
    expect(focused?.top).toBeGreaterThanOrEqual(
      (header?.y ?? 0) + (header?.height ?? 0),
    );
  });

  test("the pages and a search with typing mistakes", async ({ page }) => {
    await openList(page);
    const pages = page.getByRole("navigation", { name: "Paginação" });
    await expect(pages.getByRole("link", { name: "Página 1" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(page.getByRole("table").getByRole("link")).toHaveCount(25);

    await pages.getByRole("link", { name: "Página 5" }).click();
    await expect(page).toHaveURL(/pagina=5/);
    await expect(page.getByRole("table").getByRole("link")).toHaveCount(22);
    await expect(pages.getByText("Próxima")).toHaveAttribute(
      "aria-disabled",
      "true",
    );

    await page
      .getByRole("searchbox", { name: /Buscar por nome, código ou CNPJ/ })
      .fill("comercal jacana");

    await expect(page).toHaveURL(/busca=comercal/);
    await expect(page).not.toHaveURL(/pagina=/);
    await expect(page.getByRole("table").getByRole("link").first()).toHaveText(
      "Comercial Jaçanã Ltda",
    );
  });
});

const VIEWPORTS = [
  { name: "laptop", width: 1280, height: 720 },
  { name: "tablet", width: 800, height: 1024 },
  { name: "phone", width: 390, height: 844 },
] as const;

for (const viewport of VIEWPORTS) {
  for (const theme of ["light", "dark"] as const) {
    test.describe(`client pages, ${viewport.name}, ${theme} theme`, () => {
      test.use({
        viewport: { width: viewport.width, height: viewport.height },
        colorScheme: theme,
      });

      test.beforeEach(async ({ page }) => {
        await simulateApi(page);
      });

      test("page 2 is accessible and fits the width", async ({ page }) => {
        await openList(page, "/clientes?pagina=2");

        await expect(
          page.getByRole("navigation", { name: "Paginação" }),
        ).toBeVisible();
        const overflow = await page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth,
        );
        expect(overflow).toBeLessThanOrEqual(0);
        await expectNoAccessibilityViolations(page);
      });
    });
  }
}

test.describe("phone, 390 px", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test.beforeEach(async ({ page }) => {
    await simulateApi(page);
  });

  test("the header scrolls away, Sair stays and the pagination is compact", async ({
    page,
  }) => {
    await openList(page, "/clientes?pagina=2");
    const pages = page.getByRole("navigation", { name: "Paginação" });

    await expect(pages.getByText("Página 2 de 5")).toBeVisible();
    await expect(pages.getByRole("link", { name: "Página 3" })).toBeHidden();
    await expect(pages.getByRole("link", { name: "Anterior" })).toBeVisible();
    await expect(pages.getByRole("link", { name: "Próxima" })).toBeVisible();

    await scrollToEnd(page);
    await expect(page.getByRole("banner")).not.toBeInViewport();
    const menu = page.getByRole("navigation", { name: "Menu" });
    await expect(menu.getByRole("button", { name: "Sair" })).toBeInViewport({
      ratio: 1,
    });
    await expect(
      menu.getByRole("combobox", { name: "Ir para" }),
    ).toBeInViewport({
      ratio: 1,
    });
  });

  test("the focus is never hidden under the menu bar", async ({ page }) => {
    await openList(page);
    const cards = page
      .getByRole("main")
      .getByRole("link", { name: /\S/ })
      .filter({ visible: true });
    await cards.nth(10).focus();
    // The previous card sits under the bar, inside the window.
    await page.evaluate(() => {
      const visible = [...document.querySelectorAll("main a")].filter(
        (link) => (link as HTMLElement).offsetParent !== null,
      );
      const card = visible[9];
      if (card) {
        window.scrollBy(0, card.getBoundingClientRect().top - 20);
      }
    });

    await page.keyboard.press("Shift+Tab");

    const bar = await page
      .getByRole("navigation", { name: "Menu" })
      .boundingBox();
    const top = await page.evaluate(
      () => document.activeElement?.getBoundingClientRect().top ?? 0,
    );
    expect(top).toBeGreaterThanOrEqual((bar?.y ?? 0) + (bar?.height ?? 0));
  });
});
