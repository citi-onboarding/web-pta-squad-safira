import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CustomerSearch } from "../components/customer-search";

const LABEL = "Buscar por nome, código ou CNPJ (com ou sem pontuação)";

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
});

afterEach(() => {
  vi.useRealTimers();
});

function setup(initialValue = "") {
  const onSearch = vi.fn();
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
  render(<CustomerSearch initialValue={initialValue} onSearch={onSearch} />);
  return {
    onSearch,
    user,
    field: screen.getByRole("searchbox", { name: LABEL }),
  };
}

describe("CustomerSearch", () => {
  it("searches the term after the person stops typing", async () => {
    const { onSearch, user, field } = setup();

    await user.type(field, "exemplo");
    expect(onSearch).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(300);
    });

    expect(onSearch).toHaveBeenCalledTimes(1);
    expect(onSearch).toHaveBeenCalledWith("exemplo");
  });

  it("sends only the last term when the person keeps typing", async () => {
    const { onSearch, user, field } = setup();

    await user.type(field, "exe");
    act(() => {
      vi.advanceTimersByTime(200);
    });
    await user.type(field, "mplo");
    act(() => {
      vi.advanceTimersByTime(300);
    });

    expect(onSearch).toHaveBeenCalledTimes(1);
    expect(onSearch).toHaveBeenCalledWith("exemplo");
  });

  it("sends the term as typed, punctuation included", async () => {
    const { onSearch, user, field } = setup();

    await user.type(field, "11.222.333/0001-81");
    act(() => {
      vi.advanceTimersByTime(300);
    });

    expect(onSearch).toHaveBeenCalledWith("11.222.333/0001-81");
  });

  it("starts with the term kept in the address", () => {
    const { field } = setup("exemplo");

    expect(field).toHaveValue("exemplo");
  });

  it("asks for the whole portfolio again when the field is cleared", async () => {
    const { onSearch, user, field } = setup("exemplo");

    await user.clear(field);
    act(() => {
      vi.advanceTimersByTime(300);
    });

    expect(onSearch).toHaveBeenLastCalledWith("");
  });
});
