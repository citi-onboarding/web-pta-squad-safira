import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { CustomerDetail } from "../components/customer-detail";
import type { CustomerProfile } from "../types/customer";
import { customerProfile, exemplo } from "./customer-test-data";

function renderDetail(
  customer: CustomerProfile = customerProfile(),
  canStartOrders = true,
) {
  return render(
    <MemoryRouter>
      <CustomerDetail
        customer={customer}
        canStartOrders={canStartOrders}
        backTo="/clientes"
        orders={<p>Bloco de pedidos do cliente</p>}
      />
    </MemoryRouter>,
  );
}

function creditSummary() {
  return screen.getByRole("region", { name: "Limite disponível" });
}

describe("CustomerDetail: client data", () => {
  it("shows the name as the title, status, code, CNPJ, segment, city, salesperson and the way back", () => {
    renderDetail();

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Construtora Exemplo Ltda",
      }),
    ).toBeInTheDocument();
    for (const text of [
      "Ativo",
      "C9001",
      "11.222.333/0001-81",
      "Construtora",
      "Recife/PE",
      "Patrícia Lima",
    ]) {
      expect(screen.getAllByText(text).length).toBeGreaterThan(0);
    }
    expect(
      screen.getByRole("link", { name: "Voltar para Clientes" }),
    ).toHaveAttribute("href", "/clientes");
  });

  it("keeps the available limit below the fixed header when it stays in place", () => {
    renderDetail();

    // The header is h-16 and stays in place from tablet width up (app-shell).
    expect(creditSummary()).toHaveClass("lg:sticky", "lg:top-22");
  });

  it("shows the salesperson code when there is no name", () => {
    renderDetail(
      customerProfile({ vendedorNome: null, codigoVendedor: "V09" }),
    );

    expect(screen.getByText("V09")).toBeInTheDocument();
  });

  it("shows when the client data was synchronized, in Recife time", () => {
    renderDetail();

    expect(screen.getByText("Dados de 27/11/2026 10:00")).toBeInTheDocument();
  });

  it("omits the data time when there was no synchronization", () => {
    renderDetail(
      customerProfile({
        ultimaSincronizacao: { clientesEm: null, titulosEm: null },
      }),
    );

    expect(screen.queryByText(/^Dados de/)).not.toBeInTheDocument();
  });
});

describe("CustomerDetail: credit summary (RN-01)", () => {
  it("shows the available credit and the sum, in reais, as calculated by the back end", () => {
    renderDetail();

    const summary = creditSummary();
    // The available amount shows twice: in large type and at the end of the sum.
    expect(within(summary).getAllByText("R$ 12.000,00")).toHaveLength(2);
    expect(within(summary).getByText("R$ 20.000,00")).toBeInTheDocument();
    expect(within(summary).getByText("R$ 5.000,00")).toBeInTheDocument();
    expect(within(summary).getByText("R$ 3.000,00")).toBeInTheDocument();
    expect(within(summary).getByText("R$ 0,00")).toBeInTheDocument();
    for (const label of [
      "Limite de crédito",
      "Em aberto",
      "Vencido",
      "Pedidos enviados não faturados",
      "Disponível",
    ]) {
      expect(within(summary).getByText(label)).toBeInTheDocument();
    }
  });

  it("subtracts the orders sent and not billed yet in the sum (BACK-07)", () => {
    renderDetail(
      customerProfile({
        credito: {
          limiteCreditoCentavos: 2_000_000,
          emAbertoCentavos: 500_000,
          vencidoCentavos: 300_000,
          pedidosNaoFaturadosCentavos: 150_000,
          limiteDisponivelCentavos: 1_050_000,
        },
      }),
    );

    const summary = creditSummary();
    const term = within(summary).getByText("Pedidos enviados não faturados");
    // The term reads as a subtraction, like "Em aberto" and "Vencido".
    expect(term.closest("dt")).toHaveTextContent(
      "− Pedidos enviados não faturados",
    );
    expect(term.closest("dt")?.nextElementSibling).toHaveTextContent(
      "R$ 1.500,00",
    );
    expect(within(summary).getAllByText("R$ 10.500,00")).toHaveLength(2);
    // Open, overdue, and unbilled: 950000 of 2000000 cents.
    expect(
      within(summary).getByText("Usado: 48% do limite"),
    ).toBeInTheDocument();
  });

  it("never recalculates the available credit", () => {
    renderDetail(
      customerProfile({
        credito: {
          limiteCreditoCentavos: 2_000_000,
          emAbertoCentavos: 500_000,
          vencidoCentavos: 300_000,
          pedidosNaoFaturadosCentavos: 0,
          limiteDisponivelCentavos: 987_654,
        },
      }),
    );

    expect(within(creditSummary()).getAllByText("R$ 9.876,54")).toHaveLength(2);
  });

  it("tells in text how much of the limit is used", () => {
    renderDetail();

    expect(
      within(creditSummary()).getByText("Usado: 40% do limite"),
    ).toBeInTheDocument();
  });

  it("shows a client above the limit with a minus sign and in words", () => {
    renderDetail(
      customerProfile({
        credito: {
          limiteCreditoCentavos: 1_000_000,
          emAbertoCentavos: 950_000,
          vencidoCentavos: 300_000,
          pedidosNaoFaturadosCentavos: 0,
          limiteDisponivelCentavos: -250_000,
        },
      }),
    );

    const summary = creditSummary();
    expect(within(summary).getAllByText("-R$ 2.500,00")).toHaveLength(2);
    expect(within(summary).getByText("Acima do limite")).toBeInTheDocument();
    expect(
      within(summary).getByText("Usado: 100% do limite"),
    ).toBeInTheDocument();
  });
});

describe("CustomerDetail: overdue receivables", () => {
  it("lists number, installment, due date, days overdue and amount", () => {
    renderDetail();

    const table = screen.getByRole("table", { name: "Títulos vencidos" });
    const row = within(table).getAllByRole("row")[1];
    for (const text of [
      "NF-1201",
      "2",
      "17/11/2026",
      "10 dias",
      "R$ 3.000,00",
    ]) {
      expect(within(row).getByText(text)).toBeInTheDocument();
    }
  });

  it("says there is none", () => {
    renderDetail(customerProfile({ titulosVencidos: [] }));

    expect(screen.getByText("Nenhum título vencido.")).toBeInTheDocument();
  });
});

describe("CustomerDetail: actions (RN-02)", () => {
  it("leads an active client to a new order and to the triage", () => {
    renderDetail();

    expect(screen.getByRole("link", { name: "+ Novo pedido" })).toHaveAttribute(
      "href",
      `/pedidos/novo?cliente=${exemplo.id}`,
    );
    expect(
      screen.getByRole("link", { name: "Subir documento na triagem" }),
    ).toHaveAttribute("href", `/triagem?cliente=${exemplo.id}`);
  });

  it.each([
    [
      "BLOQUEADO",
      "Bloqueado",
      "Cliente bloqueado: não pode receber pedido novo.",
    ],
    ["INATIVO", "Inativo", "Cliente inativo: não pode receber pedido novo."],
  ] as const)(
    "disables the new order of a %s client and says why",
    (status, chip, reason) => {
      renderDetail(customerProfile({ status }));

      expect(
        screen.getByRole("button", { name: "+ Novo pedido" }),
      ).toBeDisabled();
      expect(
        screen.queryByRole("link", { name: "+ Novo pedido" }),
      ).not.toBeInTheDocument();
      expect(screen.getByText(reason)).toBeInTheDocument();
      expect(screen.getAllByText(chip).length).toBeGreaterThan(0);
    },
  );

  it("offers no order or triage action to a role that does not create orders", () => {
    renderDetail(customerProfile(), false);

    expect(screen.queryByText("+ Novo pedido")).not.toBeInTheDocument();
    expect(
      screen.queryByText("Subir documento na triagem"),
    ).not.toBeInTheDocument();
  });
});

describe("CustomerDetail: reserved blocks", () => {
  it("shows the client orders block it is given, in place of the placeholder", () => {
    renderDetail();

    expect(screen.getByText("Bloco de pedidos do cliente")).toBeInTheDocument();
    expect(
      screen.queryByText("Nenhum pedido no portal ainda."),
    ).not.toBeInTheDocument();
  });

  it("keeps a place for the churn risk while none is calculated", () => {
    renderDetail(customerProfile({ risco: null }));

    expect(
      screen.getByText(
        "O risco de deixar de comprar aparece aqui quando estiver calculado.",
      ),
    ).toBeInTheDocument();
  });

  it("shows a high churn risk with its reason and calculation time", () => {
    renderDetail(
      customerProfile({
        risco: {
          faixa: "ALTO",
          motivoPrincipal: "Está há 75 dias sem comprar.",
          // 06:00 in Recife.
          calculadoEm: "2026-12-07T09:00:00.000Z",
        },
      }),
    );

    const card = screen.getByRole("region", {
      name: "Risco de deixar de comprar",
    });
    expect(within(card).getByText("Risco alto")).toBeVisible();
    expect(within(card).getByRole("term")).toHaveTextContent(
      "Motivo principal",
    );
    expect(within(card).getByRole("definition")).toHaveTextContent(
      "Está há 75 dias sem comprar.",
    );
    expect(
      within(card).getByText("Calculado em 07/12/2026 06:00"),
    ).toBeVisible();
    expect(
      within(card).queryByText(
        "O risco de deixar de comprar aparece aqui quando estiver calculado.",
      ),
    ).not.toBeInTheDocument();
  });

  it.each([
    ["MEDIO", "Risco médio"],
    ["BAIXO", "Risco baixo"],
  ] as const)("shows the %s band in words", (faixa, text) => {
    renderDetail(
      customerProfile({
        risco: {
          faixa,
          motivoPrincipal: "Compra no ritmo de sempre.",
          calculadoEm: "2026-12-07T09:00:00.000Z",
        },
      }),
    );

    expect(screen.getByText(text)).toBeVisible();
    expect(screen.getByText("Compra no ritmo de sempre.")).toBeVisible();
  });

  it("shows the contact given by the page inside the risk card", () => {
    render(
      <MemoryRouter>
        <CustomerDetail
          customer={customerProfile({
            risco: {
              faixa: "ALTO",
              motivoPrincipal: "Está há 75 dias sem comprar.",
              calculadoEm: "2026-12-07T09:00:00.000Z",
            },
          })}
          canStartOrders
          backTo="/clientes"
          orders={null}
          riskContact={<p>Contato até 09/12/2026</p>}
        />
      </MemoryRouter>,
    );

    const card = screen.getByRole("region", {
      name: "Risco de deixar de comprar",
    });
    expect(within(card).getByText("Contato até 09/12/2026")).toBeVisible();
  });
});

describe("CustomerDetail: expired contract", () => {
  const warning =
    "Contrato do cliente vencido em 09/12/2026. O pedido não pode ser enviado até a renovação do contrato. Fale com a gerente comercial.";

  it("warns with the date and keeps the new order link", () => {
    renderDetail(customerProfile({ contratoVencidoEm: "2026-12-09" }));

    expect(screen.getByText(warning)).toBeVisible();
    expect(screen.getByRole("link", { name: "+ Novo pedido" })).toHaveAttribute(
      "href",
      `/pedidos/novo?cliente=${exemplo.id}`,
    );
  });

  it("says nothing about the contract when it is not expired", () => {
    renderDetail(customerProfile({ contratoVencidoEm: null }));

    expect(screen.queryByText(/Contrato do cliente/)).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "+ Novo pedido" }),
    ).toBeInTheDocument();
  });
});
