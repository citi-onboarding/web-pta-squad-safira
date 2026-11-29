import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { CustomerList } from "../components/customer-list";
import type { CustomerPage } from "../types/customer";
import { acimaDoLimite, customerPage, exemplo } from "./customer-test-data";

function renderList(
  page: CustomerPage,
  portfolio: "own" | "all" = "own",
  busca = "",
) {
  return render(
    <MemoryRouter>
      <CustomerList page={page} portfolio={portfolio} busca={busca} />
    </MemoryRouter>,
  );
}

// The table and the phone cards show the same rows; the table is enough here.
function table() {
  return screen.getByRole("table");
}

describe("CustomerList", () => {
  it("tells a salesperson that only their portfolio is shown", () => {
    renderList(customerPage([exemplo], 28), "own");

    expect(
      screen.getByText("Mostrando só a sua carteira (28 clientes)."),
    ).toBeInTheDocument();
  });

  it("uses the singular when the portfolio total is 1", () => {
    renderList(customerPage([exemplo], 1), "own");

    expect(
      screen.getByText("Mostrando só a sua carteira (1 cliente)."),
    ).toBeInTheDocument();
  });

  it("tells the other roles that every portfolio is shown", () => {
    renderList(customerPage(), "all");

    expect(
      screen.getByText("Clientes de todas as carteiras."),
    ).toBeInTheDocument();
  });

  it("shows code, company name, formatted CNPJ, city and state, status and available credit", () => {
    renderList(customerPage([exemplo]));

    const row = within(table()).getAllByRole("row")[1];
    for (const text of [
      "C9001",
      "Construtora Exemplo Ltda",
      "11.222.333/0001-81",
      "Recife/PE",
      "Ativo",
      "R$ 12.000,00",
    ]) {
      expect(within(row).getByText(text)).toBeInTheDocument();
    }
  });

  it("shows a negative available credit with a minus sign", () => {
    renderList(customerPage([acimaDoLimite]));

    expect(within(table()).getByText("-R$ 2.500,00")).toBeInTheDocument();
  });

  it("hides the salesperson column from a salesperson", () => {
    renderList(customerPage(), "own");

    expect(
      within(table()).queryByRole("columnheader", { name: "Vendedor" }),
    ).not.toBeInTheDocument();
    expect(
      within(table()).queryByText("Patrícia Lima"),
    ).not.toBeInTheDocument();
  });

  it("shows the salesperson name, or the code without a name, to the other roles", () => {
    renderList(customerPage(), "all");

    expect(
      within(table()).getByRole("columnheader", { name: "Vendedor" }),
    ).toBeInTheDocument();
    expect(within(table()).getByText("Patrícia Lima")).toBeInTheDocument();
    expect(within(table()).getByText("V09")).toBeInTheDocument();
  });

  it("opens the profile from the client name", () => {
    renderList(customerPage([exemplo]));

    expect(
      within(table()).getByRole("link", { name: "Construtora Exemplo Ltda" }),
    ).toHaveAttribute("href", `/clientes/${exemplo.id}`);
  });

  it("says nothing was found for a term without results", () => {
    renderList(customerPage([]), "own", "não existe");

    expect(
      screen.getByText("Nenhum cliente encontrado na sua busca."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("tells a salesperson that the portfolio is empty", () => {
    renderList(customerPage([]), "own", "");

    expect(
      screen.getByText("Nenhum cliente na sua carteira."),
    ).toBeInTheDocument();
  });

  it("tells the other roles that there is no client", () => {
    renderList(customerPage([]), "all", "");

    expect(screen.getByText("Nenhum cliente cadastrado.")).toBeInTheDocument();
  });

  it("asks to refine the search when there are more matches than shown", () => {
    const sixty = Array.from({ length: 60 }, (_, index) => ({
      ...exemplo,
      id: `0f8b3c2a-1d4e-4f5a-8b9c-${String(index).padStart(12, "0")}`,
      codigoErp: `L${String(index + 1).padStart(3, "0")}`,
    }));
    renderList(customerPage(sixty, 120), "all", "loja");

    expect(
      screen.getByText("Mostrando 60 de 120. Refine a busca."),
    ).toBeInTheDocument();
  });

  it("does not ask to refine when every match is shown", () => {
    renderList(customerPage());

    expect(screen.queryByText(/Refine a busca/)).not.toBeInTheDocument();
  });
});
