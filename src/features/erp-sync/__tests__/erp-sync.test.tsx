import { render, screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { server } from "@/shared/testing/msw/server";

import { getSyncStatus } from "../api/get-sync-status";
import { ErpDownBanner } from "../components/erp-down-banner";
import { ErpSyncIndicator } from "../components/erp-sync-indicator";
import { syncStatusQueryOptions } from "../queries/sync-status-query";
import type { SyncStatus } from "../types/sync-status";

const API_URL = "http://api.test";

// 10:03 in Recife. Shape from the BACK-03 contract (pull request #16).
const succeeded: SyncStatus = {
  ultimaSincronizacaoOk: "2026-11-27T13:03:00.000Z",
  ultimoResultado: "SUCESSO",
};
const failed: SyncStatus = { ...succeeded, ultimoResultado: "FALHA" };
const never: SyncStatus = {
  ultimaSincronizacaoOk: null,
  ultimoResultado: null,
};

describe("getSyncStatus", () => {
  it("reads the status of the last synchronization", async () => {
    server.use(
      http.get(`${API_URL}/sync/status`, () => HttpResponse.json(succeeded)),
    );

    await expect(
      getSyncStatus(createApiClient({ baseUrl: API_URL })),
    ).resolves.toEqual(succeeded);
  });

  it("keys the query and does not retry a failure", () => {
    const options = syncStatusQueryOptions(
      createApiClient({ baseUrl: API_URL }),
    );

    expect(options.queryKey).toEqual(["erp-sync", "status"]);
    expect(options.retry).toBe(false);
  });
});

describe("ErpSyncIndicator", () => {
  it("shows when the data was last synchronized", () => {
    render(<ErpSyncIndicator status={succeeded} />);

    expect(
      screen.getByText("Sincronizado com o ERP em 27/11/2026 10:03"),
    ).toBeInTheDocument();
  });

  it("says the ERP is down when the latest run failed", () => {
    render(<ErpSyncIndicator status={failed} />);

    expect(
      screen.getByText("ERP fora do ar · dados de 27/11/2026 10:03"),
    ).toBeInTheDocument();
  });

  it.each([
    ["nothing was synchronized yet", never],
    ["the status could not be read", undefined],
  ])("shows nothing when %s", (_case, status) => {
    const { container } = render(<ErpSyncIndicator status={status} />);

    expect(container).toBeEmptyDOMElement();
  });
});

describe("ErpDownBanner", () => {
  it("warns that the ERP is down and since when the data is", () => {
    render(<ErpDownBanner status={failed} />);

    expect(screen.getByRole("alert")).toHaveTextContent(
      "O ERP está fora do ar. Você está vendo os dados sincronizados em 27/11/2026 10:03.",
    );
  });

  it.each([
    ["the ERP is working", succeeded],
    ["nothing was synchronized yet", { ...never, ultimoResultado: "FALHA" }],
    ["the status could not be read", undefined],
  ] as const)("is not shown when %s", (_case, status) => {
    const { container } = render(<ErpDownBanner status={status} />);

    expect(container).toBeEmptyDOMElement();
  });
});
