import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { server } from "@/shared/testing/msw/server";

import { ContactRecording } from "../components/contact-recording";
import { useContactRecording } from "../lib/use-contact-recording";
import {
  API_URL,
  contactProblem,
  createTestClient,
  highRisk,
} from "./churn-risk-test-data";

// The flow of "Registrar contato": the hook keeps the state and the
// handlers, the component renders the message and the dialog.

function Screen({ client }: { client: ApiClient }) {
  const recording = useContactRecording(client);
  return (
    <>
      <button
        type="button"
        onClick={() => {
          recording.start(highRisk());
        }}
      >
        Abrir
      </button>
      <ContactRecording recording={recording} />
    </>
  );
}

function renderScreen() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={queryClient}>
      <Screen client={createTestClient()} />
    </QueryClientProvider>,
  );
}

describe("ContactRecording", () => {
  it("opens the dialog for the chosen client", async () => {
    renderScreen();

    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "Abrir" }));

    const dialog = await screen.findByRole("dialog", {
      name: "Registrar contato",
    });
    expect(
      within(dialog).getByText(
        /Registre a tentativa de contato com Construtora/,
      ),
    ).toBeInTheDocument();
  });

  it("closes the dialog on a refusal and focuses the message", async () => {
    server.use(
      http.post(`${API_URL}/clientes-em-risco/:riscoId/contato`, () =>
        HttpResponse.json(contactProblem("CONTATO_JA_REGISTRADO"), {
          status: 409,
        }),
      ),
    );
    renderScreen();
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: "Abrir" }));
    const dialog = within(
      await screen.findByRole("dialog", { name: "Registrar contato" }),
    );
    await user.selectOptions(
      dialog.getByRole("combobox", { name: "Resultado" }),
      "Não atendeu",
    );
    await user.type(
      dialog.getByRole("textbox", { name: "Próxima ação" }),
      "Ligar amanhã.",
    );
    await user.click(dialog.getByRole("button", { name: "Registrar contato" }));

    const notice = await screen.findByText(
      "O contato deste cliente já foi registrado.",
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await waitFor(() => {
      expect(notice.closest("[tabindex]")).toHaveFocus();
    });
  });
});
