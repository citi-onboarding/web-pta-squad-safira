import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { delay, http, HttpResponse } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { beforeEach, describe, expect, it } from "vitest";

import { createAuthApiClient } from "@/features/auth/api/auth-api-client";
import { AuthApiClientProvider } from "@/features/auth/components/auth-api-client-provider";
import {
  runsOfEachResult,
  syncRun,
  syncRunPage,
} from "@/features/erp-sync/__tests__/sync-run-test-data";
import type { SyncRunPage } from "@/features/erp-sync/types/sync-runs";
import { env } from "@/shared/lib/env/env";
import { server } from "@/shared/testing/msw/server";

import { routes } from "../router";

const API = env.VITE_API_URL;

const ADMINISTRATOR = {
  id: "c4d5e6f7-a8b9-4c0d-9e1f-2a3b4c5d6e7f",
  nome: "Lucas Moura",
  papel: "ADMINISTRADOR",
};

type Role = "VENDEDOR" | "GERENTE" | "FINANCEIRO" | "ADMINISTRADOR";

// The query of every GET /sync/registros, as an object, in order.
let asked: Record<string, string>[] = [];

function answerRuns(
  answer: (query: URLSearchParams) => SyncRunPage | Response = () =>
    syncRunPage(runsOfEachResult),
) {
  server.use(
    http.get(`${API}/sync/registros`, ({ request }) => {
      const query = new URL(request.url).searchParams;
      asked.push(Object.fromEntries(query));
      const result = answer(query);
      return result instanceof Response ? result : HttpResponse.json(result);
    }),
  );
}

beforeEach(() => {
  asked = [];
});

function renderAt(path: string, role: Role = "ADMINISTRADOR") {
  server.use(
    http.get(`${API}/auth/me`, () =>
      HttpResponse.json({ ...ADMINISTRATOR, papel: role }),
    ),
  );
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  render(
    <QueryClientProvider client={queryClient}>
      <AuthApiClientProvider client={createAuthApiClient()}>
        <RouterProvider router={router} />
      </AuthApiClientProvider>
    </QueryClientProvider>,
  );

  return router;
}

function address(router: ReturnType<typeof renderAt>) {
  return `${router.state.location.pathname}${router.state.location.search}`;
}

// Pages of 45 cycles: 20, 20, and 5.
function pagedRuns(query: URLSearchParams) {
  const pagina = Number(query.get("pagina") ?? 1);
  if (pagina > 3) {
    return syncRunPage([], 45, pagina);
  }
  return syncRunPage(
    [syncRun({ detalhe: `Página ${String(pagina)} do registro` })],
    45,
    pagina,
  );
}

describe("ERP synchronization page", () => {
  it("shows the title, the text, and the cycles to the administrator", async () => {
    answerRuns();
    renderAt("/sync");

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Sincronização com o ERP",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Roda pelo menos a cada hora e busca só o que mudou. A chave do ERP fica só no servidor.",
      ),
    ).toBeVisible();
    const table = within(await screen.findByRole("table"));
    expect(table.getByText("Incremental · títulos")).toBeVisible();
    expect(table.getByText("ERP fora do ar")).toBeVisible();
    expect(asked).toEqual([{}]);
  });

  it("lists the entry after Usuários in the administrator's menu", async () => {
    answerRuns();
    renderAt("/sync");

    const menu = await screen.findByRole("navigation", { name: /menu/i });
    const links = within(menu).getAllByRole("link");
    expect(links.map((link) => link.textContent)).toEqual([
      "Usuários",
      "Sincronização com o ERP",
    ]);
    expect(
      within(menu).getByRole("link", { name: "Sincronização com o ERP" }),
    ).toHaveAttribute("aria-current", "page");
  });

  it.each(["VENDEDOR", "GERENTE", "FINANCEIRO"] as const)(
    "denies the page to %s without asking for the cycles",
    async (role) => {
      answerRuns();
      renderAt("/sync", role);

      expect(
        await screen.findByText("Você não tem acesso a esta página"),
      ).toBeVisible();
      expect(
        screen.queryByRole("heading", { name: "Sincronização com o ERP" }),
      ).not.toBeInTheDocument();
      expect(asked).toEqual([]);
    },
  );

  it("keeps the page in the address and asks the server for it", async () => {
    answerRuns(pagedRuns);
    const router = renderAt("/sync");
    const user = userEvent.setup();

    await screen.findByRole("table");
    await user.click(
      within(screen.getByRole("navigation", { name: "Paginação" })).getByRole(
        "link",
        { name: "Próxima" },
      ),
    );

    await waitFor(() => {
      expect(address(router)).toBe("/sync?pagina=2");
    });
    expect(
      await within(screen.getByRole("table")).findByText(
        "Página 2 do registro",
      ),
    ).toBeVisible();
    expect(asked.at(-1)).toEqual({ pagina: "2" });
  });

  it("reads an invalid page as the first", async () => {
    answerRuns(pagedRuns);
    renderAt("/sync?pagina=abc");

    expect(
      await within(await screen.findByRole("table")).findByText(
        "Página 1 do registro",
      ),
    ).toBeVisible();
    expect(asked).toEqual([{}]);
  });

  it("moves a page past the last one to the last page", async () => {
    answerRuns(pagedRuns);
    const router = renderAt("/sync?pagina=9");

    await waitFor(() => {
      expect(address(router)).toBe("/sync?pagina=3");
    });
    expect(
      await within(await screen.findByRole("table")).findByText(
        "Página 3 do registro",
      ),
    ).toBeVisible();
  });

  it("asks for page 10000 for a huge page number and moves to the last page", async () => {
    answerRuns(pagedRuns);
    const router = renderAt("/sync?pagina=99999999999999999999");

    await waitFor(() => {
      expect(address(router)).toBe("/sync?pagina=3");
    });
    expect(asked[0]).toEqual({ pagina: "10000" });
    expect(
      await within(await screen.findByRole("table")).findByText(
        "Página 3 do registro",
      ),
    ).toBeVisible();
  });

  it("shows the loading state, not the empty message, while it moves from a page past the last", async () => {
    let release: () => void = () => {};
    const lastPageAnswered = new Promise<void>((resolve) => {
      release = resolve;
    });
    server.use(
      http.get(`${API}/sync/registros`, async ({ request }) => {
        const query = new URL(request.url).searchParams;
        asked.push(Object.fromEntries(query));
        if (query.get("pagina") === "3") {
          await lastPageAnswered;
        }
        return HttpResponse.json(pagedRuns(query));
      }),
    );
    const router = renderAt("/sync?pagina=9");

    // The page past the last stays as placeholder while page 3 is asked.
    await waitFor(() => {
      expect(asked.at(-1)).toEqual({ pagina: "3" });
    });
    expect(address(router)).toBe("/sync?pagina=3");
    expect(screen.getByText("Carregando sincronizações…")).toBeInTheDocument();
    expect(
      screen.queryByText("Nenhuma sincronização registrada ainda."),
    ).not.toBeInTheDocument();

    release();
    expect(
      await within(await screen.findByRole("table")).findByText(
        "Página 3 do registro",
      ),
    ).toBeVisible();
  });

  it("takes the focus to the top of the new page after a page change", async () => {
    answerRuns(pagedRuns);
    renderAt("/sync?pagina=2");
    const user = userEvent.setup();

    await within(await screen.findByRole("table")).findByText(
      "Página 2 do registro",
    );
    await user.click(
      within(screen.getByRole("navigation", { name: "Paginação" })).getByRole(
        "link",
        { name: "Próxima" },
      ),
    );

    await waitFor(() => {
      expect(screen.getByText("Página 3 de 3.")).toHaveFocus();
    });
  });

  it("shows the loading state while the cycles load", async () => {
    server.use(
      http.get(`${API}/sync/registros`, async () => {
        await delay("infinite");
        return HttpResponse.json(syncRunPage());
      }),
    );
    renderAt("/sync");

    expect(
      await screen.findByText("Carregando sincronizações…"),
    ).toBeInTheDocument();
  });

  it("shows the error and asks again on Tentar de novo", async () => {
    let fail = true;
    answerRuns(() =>
      fail
        ? HttpResponse.json(
            { title: "Internal Server Error", status: 500 },
            { status: 500 },
          )
        : syncRunPage(runsOfEachResult),
    );
    renderAt("/sync");
    const user = userEvent.setup();

    expect(
      await screen.findByText(
        "Não foi possível carregar as sincronizações. Tente de novo.",
      ),
    ).toBeVisible();
    fail = false;
    await user.click(screen.getByRole("button", { name: "Tentar de novo" }));

    expect(
      await within(await screen.findByRole("table")).findByText(
        "ERP fora do ar",
      ),
    ).toBeVisible();
  });

  it("shows the empty message when no cycle was recorded", async () => {
    answerRuns(() => syncRunPage([], 0));
    renderAt("/sync");

    expect(
      await screen.findByText("Nenhuma sincronização registrada ainda."),
    ).toBeVisible();
  });
});
