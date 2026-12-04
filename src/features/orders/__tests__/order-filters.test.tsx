import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { OrderFilters } from "../components/order-filters";
import type { OrderStatus } from "../types/orders";

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
});

afterEach(() => {
  vi.useRealTimers();
});

function setup(busca = "", status: OrderStatus | null = null) {
  const onBuscaChange = vi.fn();
  const onStatusChange = vi.fn();
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
  const view = render(
    <OrderFilters
      busca={busca}
      status={status}
      onBuscaChange={onBuscaChange}
      onStatusChange={onStatusChange}
    />,
  );
  return {
    view,
    onBuscaChange,
    onStatusChange,
    user,
    field: screen.getByRole("searchbox", { name: "Filtrar por cliente" }),
    select: screen.getByRole("combobox", { name: "Filtrar por status" }),
  };
}

describe("OrderFilters", () => {
  it("offers every status by its chip label after Todos os status", () => {
    const { select } = setup();

    expect(
      Array.from(
        (select as HTMLSelectElement).options,
        (option) => option.textContent,
      ),
    ).toEqual([
      "Todos os status",
      "Rascunho",
      "Enviando",
      "Enviado ao ERP",
      "Erro de envio",
      "Bloqueado por crédito",
      "Aguardando financeiro",
      "Aprovado",
      "Recusado",
    ]);
  });

  it("shows the filters it receives", () => {
    const { field, select } = setup("constru", "ENVIADO_AO_ERP");

    expect(field).toHaveValue("constru");
    expect(select).toHaveDisplayValue("Enviado ao ERP");
  });

  it("filters by client 300 ms after the person stops typing", async () => {
    const { onBuscaChange, user, field } = setup();

    await user.type(field, "constru");
    expect(onBuscaChange).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(300);
    });

    expect(onBuscaChange).toHaveBeenCalledTimes(1);
    expect(onBuscaChange).toHaveBeenCalledWith("constru");
  });

  it("keeps text typed while an earlier term reaches the address", async () => {
    const { view, onBuscaChange, onStatusChange, user, field } = setup();

    await user.type(field, "ab");
    act(() => {
      vi.advanceTimersByTime(300);
    });
    await user.type(field, "c");
    // The address now brings "ab", the term searched before the "c".
    view.rerender(
      <OrderFilters
        busca="ab"
        status={null}
        onBuscaChange={onBuscaChange}
        onStatusChange={onStatusChange}
      />,
    );

    expect(field).toHaveValue("abc");
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(onBuscaChange).toHaveBeenLastCalledWith("abc");
  });

  it("follows a term that comes from outside the field", () => {
    const { view, onBuscaChange, onStatusChange, field } = setup("ab");

    view.rerender(
      <OrderFilters
        busca="constru"
        status={null}
        onBuscaChange={onBuscaChange}
        onStatusChange={onStatusChange}
      />,
    );

    expect(field).toHaveValue("constru");
  });

  it("keeps only the first 100 characters of a pasted text", async () => {
    const { user, field } = setup();

    await user.click(field);
    await user.paste(`${"a".repeat(100)}${"b".repeat(50)}`);

    expect(field).toHaveAttribute("maxLength", "100");
    expect(field).toHaveValue("a".repeat(100));
  });

  it("filters by status at once", async () => {
    const { onStatusChange, user, select } = setup();

    await user.selectOptions(select, "Erro de envio");

    expect(onStatusChange).toHaveBeenCalledWith("ERRO_DE_ENVIO");
  });

  it("clears the status with Todos os status", async () => {
    const { onStatusChange, user, select } = setup("", "RASCUNHO");

    await user.selectOptions(select, "Todos os status");

    expect(onStatusChange).toHaveBeenCalledWith(null);
  });
});
