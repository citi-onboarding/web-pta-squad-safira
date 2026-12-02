import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { Pagination } from "../pagination";

function hrefFor(page: number) {
  return page === 1 ? "/lista" : `/lista?pagina=${String(page)}`;
}

function renderPagination(page: number, pageCount: number) {
  render(
    <MemoryRouter>
      <Pagination page={page} pageCount={pageCount} hrefFor={hrefFor} />
    </MemoryRouter>,
  );
}

function pagination() {
  return screen.getByRole("navigation", { name: "Paginação" });
}

function pageLink(page: number) {
  return within(pagination()).queryByRole("link", {
    name: `Página ${String(page)}`,
  });
}

describe("Pagination", () => {
  it("marks the current page and links the others", () => {
    renderPagination(2, 5);

    expect(pageLink(2)).toHaveAttribute("aria-current", "page");
    for (const page of [1, 3, 4, 5]) {
      expect(pageLink(page)).not.toHaveAttribute("aria-current");
    }
    expect(pageLink(3)).toHaveAttribute("href", "/lista?pagina=3");
    expect(pageLink(1)).toHaveAttribute("href", "/lista");
  });

  it("links the previous and the next pages", () => {
    renderPagination(2, 5);

    expect(
      within(pagination()).getByRole("link", { name: "Anterior" }),
    ).toHaveAttribute("href", "/lista");
    expect(
      within(pagination()).getByRole("link", { name: "Próxima" }),
    ).toHaveAttribute("href", "/lista?pagina=3");
  });

  it("has no previous page on the first page", () => {
    renderPagination(1, 5);

    expect(
      within(pagination()).queryByRole("link", { name: "Anterior" }),
    ).not.toBeInTheDocument();
    expect(within(pagination()).getByText("Anterior")).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });

  it("has no next page on the last page", () => {
    renderPagination(5, 5);

    expect(
      within(pagination()).queryByRole("link", { name: "Próxima" }),
    ).not.toBeInTheDocument();
    expect(within(pagination()).getByText("Próxima")).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });

  it("shows every page up to seven pages", () => {
    renderPagination(4, 7);

    for (const page of [1, 2, 3, 4, 5, 6, 7]) {
      expect(pageLink(page)).toBeInTheDocument();
    }
    expect(within(pagination()).queryByText("…")).not.toBeInTheDocument();
  });

  it("shows the first, the last and the neighbours of the current page with many pages", () => {
    renderPagination(10, 20);

    for (const page of [1, 9, 10, 11, 20]) {
      expect(pageLink(page)).toBeInTheDocument();
    }
    for (const page of [2, 8, 12, 19]) {
      expect(pageLink(page)).not.toBeInTheDocument();
    }
    expect(within(pagination()).getAllByText("…")).toHaveLength(2);
  });

  it("shows a single skipped page instead of a gap", () => {
    renderPagination(4, 20);

    for (const page of [1, 2, 3, 4, 5, 20]) {
      expect(pageLink(page)).toBeInTheDocument();
    }
    expect(within(pagination()).getAllByText("…")).toHaveLength(1);
  });

  it("tells the phone which page it is on", () => {
    renderPagination(2, 5);

    expect(within(pagination()).getByText("Página 2 de 5")).toBeInTheDocument();
  });

  it("shows nothing when there is only one page", () => {
    renderPagination(1, 1);

    expect(
      screen.queryByRole("navigation", { name: "Paginação" }),
    ).not.toBeInTheDocument();
  });
});
