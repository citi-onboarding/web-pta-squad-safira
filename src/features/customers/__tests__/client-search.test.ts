import { describe, expect, it } from "vitest";

import { createClientSearch } from "@/shared/lib/client-search";

import { byCode, portfolio } from "./portfolio-test-data";

const search = createClientSearch(portfolio);

function codes(term: string) {
  return search(term).map((customer) => customer.codigoErp);
}

function names(term: string) {
  return search(term).map((customer) => customer.razaoSocial);
}

const collator = new Intl.Collator("pt-BR", { sensitivity: "base" });

describe("client search", () => {
  it("lists every client in company name order without a term", () => {
    const expected = [...portfolio]
      .sort(
        (a, b) =>
          collator.compare(a.razaoSocial, b.razaoSocial) ||
          a.codigoErp.localeCompare(b.codigoErp),
      )
      .map((customer) => customer.codigoErp);

    expect(codes("")).toEqual(expected);
    expect(codes("   ")).toEqual(expected);
  });

  it("finds the name with wrong and missing letters, closest first", () => {
    expect(names("comercal jacana")[0]).toBe("Comercial Jaçanã Ltda");
  });

  it("ignores accents and letter case", () => {
    expect(names("JACANA")).toContain("Comercial Jaçanã Ltda");
    expect(names("construcoes")).toContain(byCode("C0010").razaoSocial);
  });

  it("finds the name with the words in another order", () => {
    expect(names("jaçanã comercial")).toContain("Comercial Jaçanã Ltda");
  });

  it("narrows the list with each word", () => {
    expect(names("laranjal")).toEqual(
      expect.arrayContaining([
        "Distribuidora Laranjal Ltda",
        "Distribuidora Laranjal EIRELI",
      ]),
    );
    expect(names("laranjal ltda")).toEqual(["Distribuidora Laranjal Ltda"]);
  });

  it.each([
    ["eletrica ventani", ["Elétrica Ventania ME"]],
    ["instaldora coqueral", ["Instaladora Coqueiral ME"]],
    [
      "construcao serrano",
      ["Construções Serrano EIRELI", "Construções Serrano S.A."],
    ],
  ])("finds %j despite the mistakes in each word", (term, expected) => {
    expect(names(term)).toEqual(expected);
  });

  it("lists the names that contain the term before the ones that only resemble it", () => {
    const containing = portfolio.filter((customer) =>
      customer.razaoSocial.toLowerCase().includes("ventania"),
    );
    const found = names("ventania");

    expect(containing.length).toBeGreaterThan(1);
    expect(new Set(found.slice(0, containing.length))).toEqual(
      new Set(containing.map((customer) => customer.razaoSocial)),
    );
  });

  it("tolerates one wrong letter in a single word", () => {
    expect(names("ventaina")).toContain("Comercial Ventania Ltda");
    expect(names("serranno")).toContain("Distribuidora Serrano EIRELI");
  });

  it.each(["c0059", "C0059", " C0059 "])(
    "finds only the client with the code %j",
    (term) => {
      expect(codes(term)).toEqual(["C0059"]);
    },
  );

  it("finds every client whose code contains part of a code", () => {
    expect(codes("c005")).toEqual(
      expect.arrayContaining([
        "C0050",
        "C0051",
        "C0052",
        "C0053",
        "C0054",
        "C0055",
        "C0056",
        "C0057",
        "C0058",
        "C0059",
      ]),
    );
    expect(codes("c005")).toHaveLength(10);
  });

  it.each(["30.553.362/0001-70", "30553362000170", "30553362"])(
    "finds the client by the CNPJ %s, with or without punctuation",
    (term) => {
      expect(codes(term)).toEqual(["C0059"]);
    },
  );

  it("finds the client by the digits of its code", () => {
    expect(codes("0059")).toContain("C0059");
  });

  it("never matches a CNPJ with one wrong digit", () => {
    expect(codes("30.553.362/0001-71")).toEqual([]);
  });

  it.each(["-", "/", "..", " - ", "./-"])(
    "lists nobody for %j, a term without letters or digits",
    (term) => {
      expect(codes(term)).toEqual([]);
    },
  );

  it("finds S.A. written without dots", () => {
    expect(names("comercial serrano sa")).toContain("Comercial Serrano S.A.");
  });

  it.each(["s/a", "S.A.", "sa"])(
    "lists every S.A. company for %j, not the whole portfolio",
    (term) => {
      const sa = portfolio
        .filter((customer) => customer.razaoSocial.endsWith(" S.A."))
        .map((customer) => customer.razaoSocial);

      expect(sa.length).toBeGreaterThan(0);
      expect(names(term)).toEqual(expect.arrayContaining(sa));
      // Only the few other names that contain "sa", such as "Sabiá".
      expect(names(term).length).toBeLessThan(sa.length + 10);
      expect(names(term)).toEqual(names("sa"));
    },
  );

  it("never lists a client for a term nothing resembles", () => {
    expect(codes("xyzwq")).toEqual([]);
  });

  it("never returns the same client twice", () => {
    for (const term of ["0059", "distribuidora", "jaçanã"]) {
      const found = codes(term);
      expect(new Set(found).size).toBe(found.length);
    }
  });
});
