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
  render(
    <OrderFilters
      busca={busca}
      status={status}
      onBuscaChange={onBuscaChange}
      onStatusChange={onStatusChange}
    />,
  );
  return {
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
