import { describe, expect, it } from "vitest";

import { formatRange, paginate, parsePage } from "./paginate";

const items = Array.from({ length: 120 }, (_, index) => index + 1);

describe("paginate", () => {
  it("returns the first page with its range", () => {
    expect(paginate(items, 1, 25)).toEqual({
      items: items.slice(0, 25),
      page: 1,
      pageCount: 5,
      first: 1,
      last: 25,
      total: 120,
    });
  });

  it("returns a page in the middle", () => {
    const paged = paginate(items, 2, 25);

    expect(paged.items).toEqual(items.slice(25, 50));
    expect([paged.page, paged.first, paged.last]).toEqual([2, 26, 50]);
  });

  it("returns a shorter last page", () => {
    const paged = paginate(items, 5, 25);

    expect(paged.items).toEqual(items.slice(100));
    expect([paged.first, paged.last]).toEqual([101, 120]);
  });

  it("shows the last page for a number after it", () => {
    expect(paginate(items, 99, 25).page).toBe(5);
  });

  it.each([0, -3])("shows the first page for %d", (page) => {
    expect(paginate(items, page, 25).page).toBe(1);
  });

  it("keeps one page when everything fits", () => {
    expect(paginate(items.slice(0, 25), 1, 25)).toMatchObject({
      page: 1,
      pageCount: 1,
      first: 1,
      last: 25,
    });
  });

  it("has one empty page for no items", () => {
    expect(paginate([], 3, 25)).toEqual({
      items: [],
      page: 1,
      pageCount: 1,
      first: 0,
      last: 0,
      total: 0,
    });
  });
});

describe("parsePage", () => {
  it.each([
    ["3", 3],
    ["12", 12],
  ])("reads %s as page %d", (value, page) => {
    expect(parsePage(value)).toBe(page);
  });

  it.each([null, "", "0", "-2", "abc", "2.5", "1e1", " 3"])(
    "reads %j as the first page",
    (value) => {
      expect(parsePage(value)).toBe(1);
    },
  );
});

describe("formatRange", () => {
  it("writes the range of the items shown with an en dash", () => {
    expect(formatRange(26, 50, 120)).toBe("Mostrando 26–50 de 120");
  });
});
