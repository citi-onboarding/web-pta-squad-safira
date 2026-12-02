import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";

import type { Paged } from "@/shared/lib/paginate";

import { CustomerList } from "../components/customer-list";
import type { CustomerListItem } from "../types/customer";
import { acimaDoLimite, exemplo } from "./customer-test-data";

const PAGE_SIZE = 25;

// One page of the matches, as the page builds it from the search.
function pagedOf(
  itens: CustomerListItem[] = [exemplo, acimaDoLimite],
  total = itens.length,
  page = 1,
  pageCount = 1,
): Paged<CustomerListItem> {
  const first = itens.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  return {
    items: itens,
    page,
    pageCount,
    first,
    last: itens.length === 0 ? 0 : first + itens.length - 1,
    total,
  };
}

function manyClients(count: number): CustomerListItem[] {
  return Array.from({ length: count }, (_, index) => ({
    ...exemplo,
    id: `0f8b3c2a-1d4e-4f5a-8b9c-${String(index).padStart(12, "0")}`,
    codigoErp: `L${String(index + 1).padStart(3, "0")}`,
  }));
}

function renderList(
  results: Paged<CustomerListItem>,
  portfolio: "own" | "all" = "own",
  busca = "",
) {
  return render(
    <MemoryRouter>
      <CustomerList
        results={results}
        portfolio={portfolio}
        busca={busca}
        hrefForPage={(page) => `/clientes?pagina=${String(page)}`}
      />
    </MemoryRouter>,
  );
}

// The table and the phone cards show the same rows; the table is enough here.
function table() {
  return screen.getByRole("table");
}

describe("CustomerList", () => {
  it("tells a salesperson that only their portfolio is shown", () => {
    renderList(pagedOf([exemplo], 28), "own");

    expect(
      screen.getByText("Mostrando só a sua carteira (28 clientes)."),
    ).toBeInTheDocument();
  });

  it("uses the singular when the portfolio total is 1", () => {
    renderList(pagedOf([exemplo], 1), "own");

    expect(
      screen.getByText("Mostrando só a sua carteira (1 cliente)."),
    ).toBeInTheDocument();
  });

  it("tells the other roles that every portfolio is shown", () => {
    renderList(pagedOf(), "all");

    expect(
      screen.getByText("Clientes de todas as carteiras."),
    ).toBeInTheDocument();
  });

  it("shows code, company name, formatted CNPJ, city and state, status and available credit", () => {
    renderList(pagedOf([exemplo]));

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
    renderList(pagedOf([acimaDoLimite]));

    expect(within(table()).getByText("-R$ 2.500,00")).toBeInTheDocument();
  });

  it("hides the salesperson column from a salesperson", () => {
    renderList(pagedOf(), "own");

    expect(
      within(table()).queryByRole("columnheader", { name: "Vendedor" }),
    ).not.toBeInTheDocument();
    expect(
      within(table()).queryByText("Patrícia Lima"),
    ).not.toBeInTheDocument();
  });

  it("shows the salesperson name, or the code without a name, to the other roles", () => {
    renderList(pagedOf(), "all");

    expect(
      within(table()).getByRole("columnheader", { name: "Vendedor" }),
    ).toBeInTheDocument();
    expect(within(table()).getByText("Patrícia Lima")).toBeInTheDocument();
    expect(within(table()).getByText("V09")).toBeInTheDocument();
  });

  it("opens the profile from the client name", () => {
    renderList(pagedOf([exemplo]));

    expect(
      within(table()).getByRole("link", { name: "Construtora Exemplo Ltda" }),
    ).toHaveAttribute("href", `/clientes/${exemplo.id}`);
  });

  it("says nothing was found for a term without results", () => {
    renderList(pagedOf([]), "own", "não existe");

    expect(
      screen.getByText("Nenhum cliente encontrado na sua busca."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("tells a salesperson that the portfolio is empty", () => {
    renderList(pagedOf([]), "own", "");

    expect(
      screen.getByText("Nenhum cliente na sua carteira."),
    ).toBeInTheDocument();
  });

  it("tells the other roles that there is no client", () => {
    renderList(pagedOf([]), "all", "");

    expect(screen.getByText("Nenhum cliente cadastrado.")).toBeInTheDocument();
  });

  it("shows the pages when the matches do not fit one page", () => {
    renderList(pagedOf(manyClients(25), 120, 2, 5), "all", "loja");

    expect(screen.queryByText(/^Mostrando \d/)).not.toBeInTheDocument();
    expect(
      within(screen.getByRole("navigation", { name: "Paginação" })).getByRole(
        "link",
        { name: "Página 3" },
      ),
    ).toHaveAttribute("href", "/clientes?pagina=3");
    expect(screen.queryByText(/Refine a busca/)).not.toBeInTheDocument();
  });

  it("shows no pages when every match fits one page", () => {
    renderList(pagedOf());

    expect(
      screen.queryByRole("navigation", { name: "Paginação" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText(/Página \d+ de/)).not.toBeInTheDocument();
  });

  it("tells screen readers the page in the scope text", () => {
    renderList(pagedOf(manyClients(25), 120, 2, 5), "all", "loja");

    expect(
      screen.getByText("Clientes de todas as carteiras.", { exact: false }),
    ).toHaveTextContent("Clientes de todas as carteiras. Página 2 de 5.");
  });

  it("counts every match, not only the page, in the salesperson's scope", () => {
    renderList(pagedOf(manyClients(25), 40, 1, 2), "own", "loja");

    expect(
      screen.getByText("Mostrando só a sua carteira (40 clientes)."),
    ).toBeInTheDocument();
  });
});
