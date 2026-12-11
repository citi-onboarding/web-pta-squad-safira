import { describe, expect, it } from "vitest";

import { lastPage, paginate, parsePage } from "./paginate";

const items = Array.from({ length: 120 }, (_, index) => index + 1);

describe("paginate", () => {
  it("returns the first page with its range", () => {
    expect(paginate(items, 1, 25)).toEqual({
      items: items.slice(0, 25),
      page: 1,
      pageCount: 5,
      total: 120,
    });
  });

  it("returns a page in the middle", () => {
    const paged = paginate(items, 2, 25);

    expect(paged.items).toEqual(items.slice(25, 50));
    expect(paged.page).toBe(2);
  });

  it("returns a shorter last page", () => {
    const paged = paginate(items, 5, 25);

    expect(paged.items).toEqual(items.slice(100));
    expect(paged.page).toBe(5);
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
    });
  });

  it("has one empty page for no items", () => {
    expect(paginate([], 3, 25)).toEqual({
      items: [],
      page: 1,
      pageCount: 1,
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

  it.each(["10000", "10001", "99999999999999999999"])(
    "reads %s as page 10000, the largest the server accepts",
    (value) => {
      expect(parsePage(value)).toBe(10000);
    },
  );

  it.each([null, "", "0", "-2", "abc", "2.5", "1e1", " 3"])(
    "reads %j as the first page",
    (value) => {
      expect(parsePage(value)).toBe(1);
    },
  );
});

describe("lastPage", () => {
  it("counts a partial page as a page", () => {
    expect(lastPage(45, 20)).toBe(3);
  });

  it("counts full pages exactly", () => {
    expect(lastPage(40, 20)).toBe(2);
  });

  it("keeps one page when the list is empty", () => {
    expect(lastPage(0, 20)).toBe(1);
  });
});
