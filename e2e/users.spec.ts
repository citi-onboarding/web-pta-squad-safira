import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page, Route } from "@playwright/test";

// FRONT-12: the administrator's users screen in a real browser, at desktop
// and phone widths and in both themes. The API is simulated in the page with
// the shapes of the users routes in openapi.json of backend-pta-squad-safira
// (BACK-01, and BACK-14 in PR #57, commit 9a791c6).

const API = "http://localhost:3001";

const ADMINISTRATOR = {
  id: "c4d5e6f7-a8b9-4c0d-9e1f-2a3b4c5d6e7f",
  nome: "Lucas Moura",
  email: "lucas@distrilux.test",
  papel: "ADMINISTRADOR",
  ativo: true,
  codigoVendedor: null,
};

const SELLER = {
  id: "3f1c2a4e-8b7d-4c6a-9e2f-1a2b3c4d5e6f",
  nome: "Patrícia Lins",
  email: "patricia@distrilux.test",
  papel: "VENDEDOR",
  ativo: true,
  codigoVendedor: "Patrícia Lins",
};

type Sent = { method: string; path: string; body: unknown };

async function simulateApi(page: Page) {
  let users: Record<string, unknown>[] = [ADMINISTRATOR, SELLER];
  const sent: Sent[] = [];
  let created = 0;

  await page.route(`${API}/**`, async (route: Route) => {
    const request = route.request();
    const url = new URL(request.url());
    const headers = {
      "Access-Control-Allow-Origin": request.headers()["origin"] ?? "*",
      "Access-Control-Allow-Credentials": "true",
      "Access-Control-Allow-Methods": "GET, POST, PATCH, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Accept",
    };
    const method = request.method();

    if (method === "OPTIONS") {
      await route.fulfill({ status: 204, headers });
      return;
    }
    if (url.pathname === "/auth/me") {
      await route.fulfill({
        status: 200,
        headers,
        json: {
          id: ADMINISTRATOR.id,
          nome: ADMINISTRATOR.nome,
          papel: "ADMINISTRADOR",
        },
      });
      return;
    }
    if (url.pathname === "/sync/status") {
      await route.fulfill({
        status: 200,
        headers,
        json: { ultimaSincronizacaoOk: null, ultimoResultado: null },
      });
      return;
    }
    if (url.pathname === "/users/vendedores-erp") {
      const holder = (name: string) => {
        const user = users.find((each) => each.codigoVendedor === name);
        return user
          ? {
              id: user.id,
              nome: user.nome,
              ativo: user.ativo,
              papel: user.papel,
            }
          : null;
      };
      await route.fulfill({
        status: 200,
        headers,
        json: ["Juliana Freitas", "Patrícia Lins"].map((name) => ({
          codigoVendedor: name,
          usuario: holder(name),
        })),
      });
      return;
    }
    if (url.pathname === "/users" && method === "GET") {
      await route.fulfill({ status: 200, headers, json: users });
      return;
    }
    if (url.pathname === "/users" && method === "POST") {
      const body = request.postDataJSON() as Record<string, unknown>;
      sent.push({ method, path: url.pathname, body });
      created += 1;
      const user = {
        id: `0a1b2c3d-4e5f-4a6b-8c7d-8e9f0a1b2c3${String(created)}`,
        nome: body.nome,
        email: body.email,
        papel: body.papel,
        ativo: true,
        codigoVendedor: body.codigoVendedor ?? null,
      };
      users = [...users, user];
      await route.fulfill({ status: 201, headers, json: user });
      return;
    }
    if (url.pathname.startsWith("/users/") && method === "PATCH") {
      const body = request.postDataJSON() as Record<string, unknown>;
      sent.push({ method, path: url.pathname, body });
      const id = url.pathname.split("/")[2];
      const activeAdmins = users.filter(
        (each) => each.papel === "ADMINISTRADOR" && each.ativo,
      );
      if (
        body.ativo === false &&
        activeAdmins.length === 1 &&
        activeAdmins[0].id === id
      ) {
        await route.fulfill({
          status: 409,
          headers,
          contentType: "application/problem+json",
          body: JSON.stringify({
            type: "https://distrilux.dev/problems/last-administrator",
            status: 409,
            title: "Conflict",
            detail: "The portal needs an active administrator.",
            instance: url.pathname,
            requestId: "e2e",
            codigo: "ULTIMO_ADMINISTRADOR",
          }),
        });
        return;
      }
      users = users.map((each) =>
        each.id === id ? { ...each, ...body } : each,
      );
      await route.fulfill({
        status: 200,
        headers,
        json: users.find((each) => each.id === id),
      });
      return;
    }

    await route.fulfill({
      status: 404,
      headers,
      json: { title: "Not Found", status: 404, detail: "Not found." },
    });
  });

  return sent;
}

async function expectNoAccessibilityViolations(page: Page) {
  // A button that turns enabled fades its colors (transition-colors); axe
  // must measure the final colors, not a frame of the transition.
  await page.waitForFunction(() => document.getAnimations().length === 0);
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

      test("the list and the registration form are accessible and fit the width", async ({
        page,
      }) => {
        await simulateApi(page);
        await page.goto("/usuarios");

        await expect(
          page.getByRole("heading", { level: 1, name: "Usuários" }),
        ).toBeVisible();
        const list =
          viewport.name === "phone"
            ? page.getByRole("list", { name: "Usuários do portal" })
            : page.getByRole("table");
        await expect(list.getByText("patricia@distrilux.test")).toBeVisible();
        await expectNoHorizontalScroll(page);
        await expectNoAccessibilityViolations(page);

        await page.getByRole("button", { name: "Cadastrar usuário" }).click();
        const dialog = page.getByRole("dialog", { name: "Cadastrar usuário" });
        await expect(
          dialog.getByRole("option", {
            name: "Patrícia Lins (ligado a Patrícia Lins, Vendedor)",
          }),
        ).toBeDisabled();
        await expectNoHorizontalScroll(page);
        await expectNoAccessibilityViolations(page);
      });
    });
  }
}

test("the administrator registers a salesperson and another administrator, and cannot deactivate the last one", async ({
  page,
}) => {
  const sent = await simulateApi(page);
  await page.goto("/usuarios");

  await page.getByRole("button", { name: "Cadastrar usuário" }).click();
  let dialog = page.getByRole("dialog", { name: "Cadastrar usuário" });
  await dialog.getByRole("textbox", { name: "Nome" }).fill("Juliana Freitas");
  await dialog
    .getByRole("textbox", { name: "E-mail" })
    .fill("juliana@distrilux.test");
  await dialog
    .getByRole("combobox", { name: "Papel" })
    .selectOption("Vendedor");
  await dialog
    .getByRole("combobox", { name: "Vendedor no ERP" })
    .selectOption("Juliana Freitas");
  await dialog.getByLabel("Senha inicial").fill("senha-inicial");
  await dialog.getByRole("button", { name: "Cadastrar" }).click();
  await expect(dialog).toBeHidden();
  const table = page.getByRole("table");
  await expect(table.getByText("juliana@distrilux.test")).toBeVisible();

  await page.getByRole("button", { name: "Cadastrar usuário" }).click();
  dialog = page.getByRole("dialog", { name: "Cadastrar usuário" });
  await dialog.getByRole("textbox", { name: "Nome" }).fill("Marina Costa");
  await dialog
    .getByRole("textbox", { name: "E-mail" })
    .fill("marina@distrilux.test");
  await dialog
    .getByRole("combobox", { name: "Papel" })
    .selectOption("Administrador");
  await dialog.getByLabel("Senha inicial").fill("senha-inicial");
  await dialog.getByRole("button", { name: "Cadastrar" }).click();
  await expect(dialog).toBeHidden();
  await expect(table.getByText("marina@distrilux.test")).toBeVisible();

  expect(sent.map((each) => each.body)).toEqual([
    {
      nome: "Juliana Freitas",
      email: "juliana@distrilux.test",
      senha: "senha-inicial",
      papel: "VENDEDOR",
      codigoVendedor: "Juliana Freitas",
    },
    {
      nome: "Marina Costa",
      email: "marina@distrilux.test",
      senha: "senha-inicial",
      papel: "ADMINISTRADOR",
    },
  ]);

  // Marina is active too, so deactivating her is allowed; then Lucas is the
  // only active administrator and the server refuses.
  await table.getByRole("button", { name: "Editar Marina Costa" }).click();
  dialog = page.getByRole("dialog", { name: "Editar Marina Costa" });
  await dialog
    .getByRole("combobox", { name: "Situação" })
    .selectOption("Inativo");
  await dialog.getByRole("button", { name: "Salvar" }).click();
  await page
    .getByRole("dialog", { name: "Desativar Marina Costa?" })
    .getByRole("button", { name: "Desativar" })
    .click();
  await expect(page.getByRole("dialog")).toBeHidden();

  await table.getByRole("button", { name: "Editar Lucas Moura" }).click();
  dialog = page.getByRole("dialog", { name: "Editar Lucas Moura" });
  await dialog
    .getByRole("combobox", { name: "Situação" })
    .selectOption("Inativo");
  await dialog.getByRole("button", { name: "Salvar" }).click();
  await page
    .getByRole("dialog", { name: "Desativar Lucas Moura?" })
    .getByRole("button", { name: "Desativar" })
    .click();
  await expect(
    page.getByText("O portal precisa de pelo menos um administrador ativo."),
  ).toBeVisible();
  await expectNoAccessibilityViolations(page);
});
