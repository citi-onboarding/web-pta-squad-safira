import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DataTable } from "../data-table";
import type { DataTableColumn } from "../data-table";

type Client = { code: string; name: string; available: string };

const COLUMNS: DataTableColumn<Client>[] = [
  { key: "code", header: "Código", cell: (row) => row.code },
  { key: "name", header: "Razão social", cell: (row) => row.name },
  {
    key: "available",
    header: "Limite disponível",
    align: "end",
    cell: (row) => row.available,
  },
];

const ROWS: Client[] = [
  {
    code: "C0012",
    name: "Indústria Apipucos Ltda",
    available: "R$ 213.000,00",
  },
  {
    code: "C0044",
    name: "Cliente com limite negativo",
    available: "-R$ 500,00",
  },
];

function renderTable() {
  return render(
    <DataTable
      caption="Clientes"
      columns={COLUMNS}
      rows={ROWS}
      getRowKey={(row) => row.code}
    />,
  );
}

describe("DataTable", () => {
  it("names each column in a header row", () => {
    renderTable();

    const table = screen.getByRole("table", { name: "Clientes" });
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((header) => header.textContent),
    ).toEqual(["Código", "Razão social", "Limite disponível"]);
    expect(within(table).getAllByRole("row")).toHaveLength(3);
  });

  it("aligns money to the right", () => {
    renderTable();

    const table = screen.getByRole("table", { name: "Clientes" });
    expect(within(table).getByText("-R$ 500,00").closest("td")).toHaveAttribute(
      "data-align",
      "end",
    );
    expect(within(table).getByText("C0044").closest("td")).toHaveAttribute(
      "data-align",
      "start",
    );
  });

  it("offers every row as a stacked card with the same information for the phone", () => {
    renderTable();

    const cards = within(
      screen.getByRole("list", { name: "Clientes" }),
    ).getAllByRole("listitem");
    expect(cards).toHaveLength(2);
    expect(cards[1]).toHaveTextContent("Código");
    expect(cards[1]).toHaveTextContent("C0044");
    expect(cards[1]).toHaveTextContent("Limite disponível");
    expect(cards[1]).toHaveTextContent("-R$ 500,00");
  });
});

it("places a compact mobile action alongside its value while keeping the desktop column", () => {
  render(
    <DataTable
      caption="Clientes"
      columns={[
        ...COLUMNS,
        {
          key: "action",
          header: "",
          cell: () => <button type="button">Remove</button>,
        },
      ]}
      rows={ROWS.slice(0, 1)}
      getRowKey={(row) => row.code}
      mobileAction={{ key: "action", beside: "available" }}
    />,
  );

  const card = screen.getByRole("list", { name: "Clientes" });
  const value = within(card).getByText("R$ 213.000,00").closest("dd");
  expect(value).toContainElement(
    within(card).getByRole("button", { name: "Remove" }),
  );
  const table = screen.getByRole("table", { name: "Clientes" });
  expect(within(table).getAllByRole("columnheader")).toHaveLength(4);
  expect(
    within(table).getByRole("button", { name: "Remove" }),
  ).toBeInTheDocument();
});

it("draws a divider above the columns marked for it, only in the phone card", () => {
  render(
    <DataTable
      caption="Clientes"
      columns={COLUMNS.map((column) =>
        column.key === "available"
          ? { ...column, mobileDividerBefore: true }
          : column,
      )}
      rows={ROWS.slice(0, 1)}
      getRowKey={(row) => row.code}
    />,
  );

  const card = screen.getByRole("list", { name: "Clientes" });
  const pairOf = (label: string) =>
    within(card).getByText(label).closest("[data-divider]");
  expect(pairOf("Limite disponível")).toHaveAttribute("data-divider", "true");
  expect(pairOf("Código")).toHaveAttribute("data-divider", "false");
  const table = screen.getByRole("table", { name: "Clientes" });
  expect(table.querySelector("[data-divider]")).toBeNull();
});

// The order list makes its row link cover the whole row with `relative`.
it("adds the row classes to each table row and each phone card", () => {
  render(
    <DataTable
      caption="Clientes"
      columns={COLUMNS}
      rows={ROWS}
      getRowKey={(row) => row.code}
      rowClassName="relative"
    />,
  );

  const table = screen.getByRole("table", { name: "Clientes" });
  const bodyRows = within(table).getAllByRole("row").slice(1);
  expect(bodyRows).toHaveLength(2);
  for (const row of bodyRows) {
    expect(row).toHaveClass("relative");
  }
  const cards = within(
    screen.getByRole("list", { name: "Clientes" }),
  ).getAllByRole("listitem");
  expect(cards).toHaveLength(2);
  for (const card of cards) {
    expect(card).toHaveClass("relative");
  }
});

describe("DataTable row detail", () => {
  function renderWithDetail() {
    render(
      <DataTable
        caption="Clientes"
        columns={COLUMNS}
        rows={ROWS}
        getRowKey={(row) => row.code}
        rowDetail={(row) =>
          row.code === "C0012" ? <p>Títulos de {row.name}</p> : null
        }
      />,
    );
  }

  it("shows the detail of a row in a full-width row right below it", () => {
    renderWithDetail();

    const table = screen.getByRole("table", { name: "Clientes" });
    const bodyRows = within(table).getAllByRole("row").slice(1);
    expect(bodyRows).toHaveLength(3);
    expect(within(bodyRows[0] as HTMLElement).getByText("C0012")).toBeVisible();
    const detailCell = within(bodyRows[1] as HTMLElement).getByRole("cell");
    expect(detailCell).toHaveAttribute("colspan", "3");
    expect(detailCell).toHaveTextContent("Títulos de Indústria Apipucos Ltda");
  });

  it("shows the detail inside the phone card of the row", () => {
    renderWithDetail();

    const [first, second] = within(
      screen.getByRole("list", { name: "Clientes" }),
    ).getAllByRole("listitem");
    expect(first).toHaveTextContent("Títulos de Indústria Apipucos Ltda");
    expect(second).not.toHaveTextContent("Títulos de");
  });
});
