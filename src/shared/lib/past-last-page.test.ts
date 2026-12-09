import { describe, expect, it } from "vitest";

import { pageToMoveTo } from "./past-last-page";

function page(itens: number, total: number) {
  return { itens: Array.from({ length: itens }), total, tamanhoPagina: 20 };
}

describe("pageToMoveTo", () => {
  it("keeps a page that has items", () => {
    expect(pageToMoveTo(page(5, 45), 3)).toBeNull();
  });

  it("moves a page past the last one to the last page", () => {
    expect(pageToMoveTo(page(0, 45), 9)).toBe(3);
  });

  it("moves to the first page when the list is empty", () => {
    expect(pageToMoveTo(page(0, 0), 4)).toBe(1);
  });

  it("keeps the first page of an empty list", () => {
    expect(pageToMoveTo(page(0, 0), 1)).toBeNull();
  });

  it("waits while the page is not known", () => {
    expect(pageToMoveTo(undefined, 9)).toBeNull();
  });
});
