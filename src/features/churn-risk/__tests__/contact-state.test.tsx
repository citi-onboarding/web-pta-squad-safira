import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ContactState } from "../components/contact-state";
import { currentContact, highRisk, mediumRisk } from "./churn-risk-test-data";

// One rule for the contact of a client: the page and the profile use the full
// variant, the salesperson's block the compact one.

const noop = () => undefined;

// 01/12/2026 09:00 in Recife, before the calculation of 07/12/2026.
const EARLIER = "2026-12-01T12:00:00.000Z";

describe("contact state, compact variant", () => {
  it("shows the date and the result of a current contact, without the name nor the button", () => {
    render(
      <ContactState
        variant="compact"
        item={highRisk({
          contato: currentContact({ resultado: "SEM_RESPOSTA" }),
        })}
        onRecordContact={noop}
      />,
    );

    expect(
      screen.getByText("Contato em 08/12/2026: Não atendeu"),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Fernanda/)).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("shows only the date of a current contact recorded before the result existed", () => {
    render(
      <ContactState
        variant="compact"
        item={highRisk({
          contato: currentContact({ resultado: null, proximaAcao: null }),
        })}
      />,
    );

    expect(screen.getByText("Contato em 08/12/2026")).toBeInTheDocument();
  });

  it("shows the late chip and the button, without the deadline", () => {
    render(
      <ContactState
        variant="compact"
        item={highRisk({ contatoAtrasado: true })}
        onRecordContact={noop}
      />,
    );

    expect(screen.getByText("Contato atrasado")).toBeInTheDocument();
    expect(screen.queryByText(/Contato até/)).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: "Registrar contato com Construtora Exemplo Ltda",
      }),
    ).toBeInTheDocument();
  });

  it("keeps the deadline beside a contact of an earlier calculation, without the earlier contact line", () => {
    render(
      <ContactState
        variant="compact"
        item={highRisk({ contato: currentContact({ em: EARLIER }) })}
        onRecordContact={noop}
      />,
    );

    expect(screen.getByText("Contato até 09/12/2026")).toBeInTheDocument();
    expect(screen.queryByText(/Último contato/)).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Registrar contato/ }),
    ).toBeInTheDocument();
  });

  it("shows no deadline and no Sem prazo for a medium band", () => {
    render(
      <ContactState
        variant="compact"
        item={mediumRisk({ prazoContato: "2026-12-09" })}
      />,
    );

    expect(screen.queryByText(/Contato até/)).not.toBeInTheDocument();
    expect(screen.queryByText("Sem prazo")).not.toBeInTheDocument();
  });
});

describe("contact state, full variant", () => {
  it("hides the button of a client with a current contact", () => {
    render(
      <ContactState
        item={highRisk({ contato: currentContact() })}
        onRecordContact={noop}
      />,
    );

    expect(
      screen.getByText(/^Contato em 08\/12\/2026 por Fernanda Cavalcanti/),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("shows the deadline only for the high band", () => {
    render(<ContactState item={mediumRisk({ prazoContato: "2026-12-09" })} />);

    expect(screen.getByText("Sem prazo")).toBeInTheDocument();
    expect(screen.queryByText(/Contato até/)).not.toBeInTheDocument();
  });
});
