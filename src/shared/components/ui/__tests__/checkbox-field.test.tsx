import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { CheckboxField } from "../checkbox-field";

function Controlled() {
  const [checked, setChecked] = useState(false);
  return (
    <CheckboxField
      label="Só com contato atrasado"
      checked={checked}
      onChange={(event) => {
        setChecked(event.target.checked);
      }}
    />
  );
}

describe("CheckboxField", () => {
  it("is found by its visible label and toggles from the label", async () => {
    render(<Controlled />);
    const user = userEvent.setup();

    const box = screen.getByRole("checkbox", {
      name: "Só com contato atrasado",
    });
    expect(box).not.toBeChecked();
    await user.click(screen.getByText("Só com contato atrasado"));

    expect(box).toBeChecked();
  });

  it("toggles with the keyboard", async () => {
    render(<Controlled />);
    const user = userEvent.setup();

    await user.tab();
    expect(
      screen.getByRole("checkbox", { name: "Só com contato atrasado" }),
    ).toHaveFocus();
    await user.keyboard(" ");

    expect(
      screen.getByRole("checkbox", { name: "Só com contato atrasado" }),
    ).toBeChecked();
  });

  it("does not change while disabled", async () => {
    const onChange = vi.fn();
    render(
      <CheckboxField
        label="Só com contato atrasado"
        checked={false}
        disabled
        onChange={onChange}
      />,
    );

    await userEvent.setup().click(screen.getByText("Só com contato atrasado"));

    expect(
      screen.getByRole("checkbox", { name: "Só com contato atrasado" }),
    ).toBeDisabled();
    expect(onChange).not.toHaveBeenCalled();
  });
});
