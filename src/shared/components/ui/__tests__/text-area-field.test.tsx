import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { TextAreaField } from "../text-area-field";

describe("TextAreaField", () => {
  it("is found by its visible label and accepts several lines", async () => {
    render(<TextAreaField label="Próxima ação" />);
    const user = userEvent.setup();

    const field = screen.getByRole("textbox", { name: "Próxima ação" });
    await user.type(field, "Ligar{enter}na segunda");

    expect(field).toHaveValue("Ligar\nna segunda");
  });

  it("describes itself with the hint", () => {
    render(<TextAreaField label="Próxima ação" hint="Até 500 caracteres." />);

    expect(
      screen.getByRole("textbox", { name: "Próxima ação" }),
    ).toHaveAccessibleDescription("Até 500 caracteres.");
  });

  it("marks itself invalid and announces its error with the hint", () => {
    render(
      <TextAreaField
        label="Próxima ação"
        hint="Até 500 caracteres."
        error="Escreva a próxima ação."
      />,
    );

    const field = screen.getByRole("textbox", { name: "Próxima ação" });
    expect(field).toBeInvalid();
    expect(field).toHaveAccessibleDescription(
      "Até 500 caracteres. Escreva a próxima ação.",
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Escreva a próxima ação.",
    );
  });
});
