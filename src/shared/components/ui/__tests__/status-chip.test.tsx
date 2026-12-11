import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { StatusChip } from "../status-chip";
import type { ChipStatus } from "../status-chip";

const CASES: [ChipStatus, string, string][] = [
  ["ATIVO", "Ativo", "outline"],
  ["BLOQUEADO", "Bloqueado", "tinted"],
  ["INATIVO", "Inativo", "dashed"],
  ["RASCUNHO", "Rascunho", "dashed"],
  ["ENVIANDO", "Enviando", "dashed"],
  ["ENVIADO_AO_ERP", "Enviado ao ERP", "filled"],
  ["APROVADO", "Aprovado", "filled"],
  ["AGUARDANDO_FINANCEIRO", "Aguardando financeiro", "outline"],
  ["BLOQUEADO_POR_CREDITO", "Bloqueado por crédito", "tinted"],
  ["ERRO_DE_ENVIO", "Erro de envio", "error"],
  ["RECUSADO", "Recusado", "error"],
];

describe("StatusChip", () => {
  it.each(CASES)("shows %s as the text %s with an icon", (status, text) => {
    const { container } = render(<StatusChip status={status} />);

    expect(screen.getByText(text)).toBeVisible();
    const icon = container.querySelector("svg");
    expect(icon).not.toBeNull();
    expect(icon).toHaveAttribute("aria-hidden", "true");
  });

  it.each(CASES)("draws %s with the %s look", (status, _text, appearance) => {
    const { container } = render(<StatusChip status={status} />);

    expect(container.firstElementChild).toHaveAttribute(
      "data-appearance",
      appearance,
    );
  });

  it("uses the error look only for error statuses", () => {
    const errors = CASES.filter(
      ([, , appearance]) => appearance === "error",
    ).map(([status]) => status);

    expect(errors).toEqual(["ERRO_DE_ENVIO", "RECUSADO"]);
  });

  // FRONT-09: the deadline status of a contract. The contracts screen writes
  // the text (Avisar carries its date); the code decides the look, always
  // blue, never the error look.
  it.each([
    ["EM_DIA", "Em dia", "outline"],
    ["AVISAR", "Avisar até 19/12/2026", "tinted"],
    ["PRAZO_DE_AVISO_VENCIDO", "Prazo de aviso vencido", "filled"],
    ["VENCIDO", "Vencido", "dashed"],
  ] as const)(
    "shows the contract status %s with the %s text and its own look",
    (status, text, appearance) => {
      const { container } = render(<StatusChip status={status} label={text} />);

      expect(screen.getByText(text)).toBeVisible();
      expect(container.firstElementChild).toHaveAttribute(
        "data-appearance",
        appearance,
      );
      expect(container.querySelector("svg")).toHaveAttribute(
        "aria-hidden",
        "true",
      );
    },
  );

  // FRONT-11: the result of an ERP synchronization cycle. The server writes
  // the text; the code alone decides the look.
  it.each([
    ["SUCESSO", "Concluída", "filled"],
    [
      "PARCIAL",
      "Limite de uso atingido (429) · aguardou 60 s e continuou",
      "tinted",
    ],
    ["FALHA", "ERP fora do ar", "error"],
    ["EM_ANDAMENTO", "Em andamento", "outline"],
  ] as const)(
    "shows the server text of %s with the %s look and an icon",
    (status, text, appearance) => {
      const { container } = render(<StatusChip status={status} label={text} />);

      expect(screen.getByText(text)).toBeVisible();
      expect(container.firstElementChild).toHaveAttribute(
        "data-appearance",
        appearance,
      );
      expect(container.querySelector("svg")).toHaveAttribute(
        "aria-hidden",
        "true",
      );
    },
  );

  // FRONT-08: the review status of an item read from a document. The triage
  // writes the text; the code decides the look, never the error look.
  it.each([
    ["CONFERIDO", "Conferido", "filled"],
    ["REVISAR_UNIDADE", "Revisar", "tinted"],
    ["CONFIRMAR_SOMA", "Confirmar soma", "outline"],
    ["SEM_CORRESPONDENCIA", "Sem correspondência", "dashed"],
  ] as const)(
    "shows the item status %s with the %s text and its own look",
    (status, text, appearance) => {
      const { container } = render(<StatusChip status={status} label={text} />);

      expect(screen.getByText(text)).toBeVisible();
      expect(container.firstElementChild).toHaveAttribute(
        "data-appearance",
        appearance,
      );
    },
  );

  it("gives each item status its own icon", () => {
    const { container } = render(
      <>
        <StatusChip status="CONFERIDO" label="Conferido" />
        <StatusChip status="REVISAR_UNIDADE" label="Revisar" />
        <StatusChip status="CONFIRMAR_SOMA" label="Confirmar soma" />
        <StatusChip status="SEM_CORRESPONDENCIA" label="Sem correspondência" />
      </>,
    );

    const icons = [...container.querySelectorAll("svg")].map((icon) =>
      icon.getAttribute("class"),
    );
    expect(new Set(icons).size).toBe(4);
  });

  it("gives each contract status its own icon", () => {
    const { container } = render(
      <>
        <StatusChip status="EM_DIA" label="Em dia" />
        <StatusChip status="AVISAR" label="Avisar até 19/12/2026" />
        <StatusChip
          status="PRAZO_DE_AVISO_VENCIDO"
          label="Prazo de aviso vencido"
        />
        <StatusChip status="VENCIDO" label="Vencido" />
      </>,
    );

    const icons = [...container.querySelectorAll("svg")].map((icon) =>
      icon.getAttribute("class"),
    );
    expect(new Set(icons).size).toBe(4);
  });

  it("keeps the look of the result code whatever the text says", () => {
    const { container } = render(
      <StatusChip status="SUCESSO" label="Falha corrigida" />,
    );

    expect(container.firstElementChild).toHaveAttribute(
      "data-appearance",
      "filled",
    );
  });

  it("lets a long server text wrap instead of overflowing", () => {
    const { container } = render(
      <StatusChip
        status="PARCIAL"
        label="Limite de uso atingido (429) · aguardou 60 s e continuou"
      />,
    );

    expect(container.firstElementChild).not.toHaveClass("whitespace-nowrap");
  });

  it("breaks a long server word inside the chip", () => {
    render(<StatusChip status="FALHA" label="Tempo_esgotado_ao_ler_titulos" />);

    expect(screen.getByText("Tempo_esgotado_ao_ler_titulos")).toHaveClass(
      "min-w-0",
      "break-words",
    );
  });

  it("shows a result code it does not know with the informative look", () => {
    const { container } = render(
      <StatusChip status="CANCELADA" label="Cancelada pelo ERP" />,
    );

    expect(screen.getByText("Cancelada pelo ERP")).toBeVisible();
    expect(container.firstElementChild).toHaveAttribute(
      "data-appearance",
      "outline",
    );
  });

  it("draws an active client differently from a sent order", () => {
    render(
      <>
        <StatusChip status="ATIVO" />
        <StatusChip status="ENVIADO_AO_ERP" />
      </>,
    );

    expect(
      screen.getByText("Ativo").closest("[data-appearance]"),
    ).toHaveAttribute("data-appearance", "outline");
    expect(
      screen.getByText("Enviado ao ERP").closest("[data-appearance]"),
    ).toHaveAttribute("data-appearance", "filled");
  });
});
