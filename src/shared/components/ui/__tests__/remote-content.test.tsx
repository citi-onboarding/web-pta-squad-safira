import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { RemoteContent } from "../remote-content";

function renderContent(data: string | undefined, isFetching: boolean) {
  const onRetry = vi.fn();
  render(
    <RemoteContent
      data={data}
      isFetching={isFetching}
      loadingLabel="Carregando itens…"
      errorMessage="Não foi possível carregar os itens. Tente de novo."
      onRetry={onRetry}
    >
      {(text) => <p>{text}</p>}
    </RemoteContent>,
  );
  return onRetry;
}

describe("RemoteContent", () => {
  it("shows the loading label while the first data loads", () => {
    renderContent(undefined, true);

    expect(screen.getByText("Carregando itens…")).toBeInTheDocument();
  });

  it("shows the error with a retry when there is no data", async () => {
    const onRetry = renderContent(undefined, false);

    expect(
      screen.getByText("Não foi possível carregar os itens. Tente de novo."),
    ).toBeVisible();
    await userEvent.click(
      screen.getByRole("button", { name: "Tentar de novo" }),
    );
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("keeps showing the data while it refreshes", () => {
    renderContent("Item 1", true);

    expect(screen.getByText("Item 1")).toBeVisible();
    expect(screen.queryByText("Carregando itens…")).not.toBeInTheDocument();
  });
});
