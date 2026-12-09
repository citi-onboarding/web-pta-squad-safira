import { render, screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { ApiContractError } from "@/shared/lib/api/errors";
import { server } from "@/shared/testing/msw/server";

import { getSyncRuns } from "../api/get-sync-runs";
import { SyncRunList } from "../components/sync-run-list";
import { syncRunsQueryOptions } from "../queries/sync-runs-query";
import type { SyncRunPage } from "../types/sync-runs";
import { runsOfEachResult, syncRun, syncRunPage } from "./sync-run-test-data";

const API_URL = "http://api.test";

// Answers GET /sync/registros with `page` and keeps the query of each request.
function answerWith(page: object = syncRunPage()) {
  const asked: URLSearchParams[] = [];
  server.use(
    http.get(`${API_URL}/sync/registros`, ({ request }) => {
      asked.push(new URL(request.url).searchParams);
      return HttpResponse.json(page);
    }),
  );
  return asked;
}

function renderList(page: SyncRunPage) {
  const router = createMemoryRouter(
    [
      {
        path: "/sync",
        element: (
          <SyncRunList
            page={page}
            hrefForPage={(pagina) => `/sync?pagina=${String(pagina)}`}
          />
        ),
      },
    ],
    { initialEntries: ["/sync"] },
  );
  render(<RouterProvider router={router} />);
}

describe("getSyncRuns", () => {
  it("asks for the first page with no query", async () => {
    const asked = answerWith();

    await expect(
      getSyncRuns(createApiClient({ baseUrl: API_URL }), 1),
    ).resolves.toEqual(syncRunPage());
    expect([...asked[0].keys()]).toEqual([]);
  });

  it("sends a later page as pagina", async () => {
    const asked = answerWith(syncRunPage([syncRun()], 45, 3));

    await getSyncRuns(createApiClient({ baseUrl: API_URL }), 3);

    expect(Object.fromEntries(asked[0])).toEqual({ pagina: "3" });
  });

  it("rejects an answer outside the contract", async () => {
    answerWith({ ...syncRunPage(), itens: [{ resultado: "OUTRO" }] });

    await expect(
      getSyncRuns(createApiClient({ baseUrl: API_URL }), 1),
    ).rejects.toBeInstanceOf(ApiContractError);
  });

  it("accepts a result code the portal does not know yet", async () => {
    const page = syncRunPage([
      syncRun({ resultado: "CANCELADA", resultadoTexto: "Cancelada" }),
    ]);
    answerWith(page);

    await expect(
      getSyncRuns(createApiClient({ baseUrl: API_URL }), 1),
    ).resolves.toEqual(page);
  });

  it("keys the query by page", () => {
    const options = syncRunsQueryOptions(
      createApiClient({ baseUrl: API_URL }),
      2,
    );

    expect(options.queryKey).toEqual(["erp-sync", "runs", 2]);
  });
});

describe("SyncRunList", () => {
  it("shows the columns and the server's texts, with the start in Recife time", () => {
    renderList(syncRunPage(runsOfEachResult));

    const table = within(screen.getByRole("table"));
    expect(
      table.getAllByRole("columnheader").map((cell) => cell.textContent),
    ).toEqual(["Início", "Tipo", "Resultado", "Detalhe"]);
    const rows = table.getAllByRole("row").slice(1);
    expect(rows).toHaveLength(4);
    const second = within(rows[1]);
    expect(second.getByText("08/12/2026 10:05")).toBeVisible();
    expect(second.getByText("Incremental · produtos")).toBeVisible();
    expect(second.getByText("Concluída")).toBeVisible();
    expect(second.getByText("8 lidos · 2 alterados")).toBeVisible();
  });

  it.each([
    ["Em andamento", "outline"],
    ["Concluída", "filled"],
    ["Limite de uso atingido (429) · aguardou 60 s e continuou", "tinted"],
    ["ERP fora do ar", "error"],
  ])("shows %s in the chip of its result (%s)", (text, appearance) => {
    renderList(syncRunPage(runsOfEachResult));

    const table = within(screen.getByRole("table"));
    expect(table.getByText(text).closest("[data-appearance]")).toHaveAttribute(
      "data-appearance",
      appearance,
    );
  });

  it("chooses the chip by the result code, never by the text", () => {
    renderList(
      syncRunPage([
        syncRun({ resultado: "SUCESSO", resultadoTexto: "Falha corrigida" }),
      ]),
    );

    expect(
      within(screen.getByRole("table"))
        .getByText("Falha corrigida")
        .closest("[data-appearance]"),
    ).toHaveAttribute("data-appearance", "filled");
  });

  it("lists a cycle with an unknown result code in the informative chip", () => {
    renderList(
      syncRunPage([
        ...runsOfEachResult,
        syncRun({ resultado: "CANCELADA", resultadoTexto: "Cancelada" }),
      ]),
    );

    const table = within(screen.getByRole("table"));
    expect(table.getAllByRole("row")).toHaveLength(6);
    expect(
      table.getByText("Cancelada").closest("[data-appearance]"),
    ).toHaveAttribute("data-appearance", "outline");
  });

  it("shows each cycle as a card with the four labels on the phone", () => {
    renderList(syncRunPage([syncRun()]));

    const cards = screen.getByRole("list", {
      name: "Sincronizações com o ERP",
    });
    const card = within(within(cards).getByRole("listitem"));
    for (const label of ["Início", "Tipo", "Resultado", "Detalhe"]) {
      expect(card.getByText(label)).toBeInTheDocument();
    }
    expect(card.getByText("08/12/2026 10:05")).toBeInTheDocument();
  });

  it("shows two cycles of the same type that started at the same instant", () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    renderList(
      syncRunPage([
        syncRun({ detalhe: "Rodada pela agenda" }),
        syncRun({ detalhe: "Rodada pelo administrador" }),
      ]),
    );
    const table = within(screen.getByRole("table"));

    expect(table.getByText("Rodada pela agenda")).toBeVisible();
    expect(table.getByText("Rodada pelo administrador")).toBeVisible();
    expect(errors.mock.calls.flat().join(" ")).not.toMatch(/same key/);
    errors.mockRestore();
  });

  it("shows the empty message when there is no cycle", () => {
    renderList(syncRunPage([], 0));

    expect(
      screen.getByText("Nenhuma sincronização registrada ainda."),
    ).toBeVisible();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("pages by the server's page size and links each page", () => {
    renderList(syncRunPage([syncRun()], 45, 2));

    const pages = screen.getByRole("navigation", { name: "Paginação" });
    expect(
      within(pages).getByRole("link", { name: "Página 3" }),
    ).toHaveAttribute("href", "/sync?pagina=3");
    expect(
      within(pages).getByRole("link", { name: "Página 2" }),
    ).toHaveAttribute("aria-current", "page");
    expect(
      within(pages).queryByRole("link", { name: "Página 4" }),
    ).not.toBeInTheDocument();
  });
});
