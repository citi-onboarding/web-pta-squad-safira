import { render, screen } from "@testing-library/react";
import userEvent, {
  PointerEventsCheckLevel,
} from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { Modal } from "../modal";

function Harness({
  onAction = vi.fn(),
  actionLoading = false,
  onCloseFocus,
}: {
  onAction?: () => void;
  actionLoading?: boolean;
  onCloseFocus?: () => boolean;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Recusar
      </button>
      <Modal
        open={open}
        onOpenChange={setOpen}
        title="Recusar pedido"
        cancelLabel="Voltar"
        actionLabel="Recusar pedido"
        onAction={onAction}
        actionLoading={actionLoading}
        onCloseFocus={onCloseFocus}
      >
        <label htmlFor="motivo">Motivo</label>
        <textarea id="motivo" />
      </Modal>
      <p id="outcome" tabIndex={-1}>
        Pedido recusado.
      </p>
    </>
  );
}

async function openModal() {
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Recusar" }));
  await screen.findByRole("dialog", { name: "Recusar pedido" });
  return user;
}

describe("Modal", () => {
  it("closes with Esc and gives the focus back to the button that opened it", async () => {
    render(<Harness />);
    const user = await openModal();

    await user.keyboard("{Escape}");

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Recusar" })).toHaveFocus();
  });

  it("closes with the cancel action", async () => {
    render(<Harness />);
    const user = await openModal();

    await user.click(screen.getByRole("button", { name: "Voltar" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("runs its action", async () => {
    const onAction = vi.fn();
    render(<Harness onAction={onAction} />);
    const user = await openModal();

    await user.click(screen.getByRole("button", { name: "Recusar pedido" }));

    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it("keeps the keyboard focus inside while open", async () => {
    render(<Harness />);
    const user = await openModal();
    const dialog = screen.getByRole("dialog", { name: "Recusar pedido" });

    for (let step = 0; step < 6; step += 1) {
      await user.tab();
      expect(dialog).toContainElement(document.activeElement as HTMLElement);
    }
  });

  it("stays open while its action is in progress", async () => {
    render(<Harness actionLoading />);
    const user = await openModal();
    const dialog = screen.getByRole("dialog", { name: "Recusar pedido" });

    await user.keyboard("{Escape}");
    await user.click(screen.getByRole("button", { name: "Voltar" }));
    await user.click(screen.getByRole("button", { name: "Fechar" }));
    // Radix blocks pointer events on the page behind; click it anyway.
    await userEvent
      .setup({ pointerEventsCheck: PointerEventsCheckLevel.Never })
      .click(document.body);

    expect(dialog).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Voltar" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Fechar" })).toBeDisabled();
  });

  it("lets the screen move the focus elsewhere when it closes", async () => {
    render(
      <Harness
        onCloseFocus={() => {
          document.getElementById("outcome")?.focus();
          return true;
        }}
      />,
    );
    const user = await openModal();

    await user.keyboard("{Escape}");

    expect(screen.getByText("Pedido recusado.")).toHaveFocus();
  });

  it("gives the focus back to the opener when the screen does not move it", async () => {
    render(<Harness onCloseFocus={() => false} />);
    const user = await openModal();

    await user.keyboard("{Escape}");

    expect(screen.getByRole("button", { name: "Recusar" })).toHaveFocus();
  });
});
