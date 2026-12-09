import { describe, expect, it } from "vitest";

import { fromOfState, isOriginAt, originState } from "./navigation-origin";

describe("navigation origin", () => {
  it("reads back the address it stored", () => {
    expect(
      fromOfState(originState("/clientes-em-risco?segmento=Revenda")),
    ).toBe("/clientes-em-risco?segmento=Revenda");
  });

  it.each([
    ["no state", null],
    ["a text", "x"],
    ["another page's state", { from: "/clientes-em-risco" }],
    ["an address that is not a path", { origin: "https://example.com" }],
    [
      "a protocol-relative address of another site",
      { origin: "//example.com/clientes-em-risco" },
    ],
    ["a value that is not text", { origin: 3 }],
  ])("finds no origin in %s", (_case, state) => {
    expect(fromOfState(state)).toBeUndefined();
  });

  it("compares the page ignoring letter case, a trailing slash and the query", () => {
    expect(
      isOriginAt("/Clientes-em-risco/?segmento=Revenda", "/clientes-em-risco"),
    ).toBe(true);
    expect(isOriginAt("/clientes-em-risco-antigos", "/clientes-em-risco")).toBe(
      false,
    );
  });
});
