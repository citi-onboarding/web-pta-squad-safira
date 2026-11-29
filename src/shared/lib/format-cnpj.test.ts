import { describe, expect, it } from "vitest";

import { formatCnpj } from "./format-cnpj";

describe("formatCnpj", () => {
  it("formats the 14 digits stored by the API as 00.000.000/0000-00", () => {
    expect(formatCnpj("11222333000181")).toBe("11.222.333/0001-81");
  });

  it("keeps a value that is not 14 digits as it came", () => {
    expect(formatCnpj("1122233300018")).toBe("1122233300018");
  });
});
