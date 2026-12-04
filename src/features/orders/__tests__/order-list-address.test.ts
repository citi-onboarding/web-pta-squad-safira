import { describe, expect, it } from "vitest";

import {
  orderListAddress,
  parseOrderListAddress,
} from "../lib/order-list-address";

function parse(query: string) {
  return parseOrderListAddress(new URLSearchParams(query));
}

describe("parseOrderListAddress", () => {
  it("reads no filter and the first page from an empty address", () => {
    expect(parse("")).toEqual({ busca: "", status: null, pagina: 1 });
  });

  it("reads the client term, the status, and the page", () => {
    expect(parse("busca=constru&status=ERRO_DE_ENVIO&pagina=3")).toEqual({
      busca: "constru",
      status: "ERRO_DE_ENVIO",
      pagina: 3,
    });
  });

  it("reads an unknown status as every status", () => {
    expect(parse("status=QUALQUER").status).toBeNull();
  });

  it("reads a page that is not a whole number of 1 or more as the first", () => {
    expect(parse("pagina=0").pagina).toBe(1);
    expect(parse("pagina=abc").pagina).toBe(1);
  });
});

describe("orderListAddress", () => {
  it("leaves out the empty filters and page 1", () => {
    expect(orderListAddress({ busca: "", status: null, pagina: 1 })).toBe(
      "/pedidos",
    );
  });

  it("keeps the client term, the status, and the page", () => {
    expect(
      orderListAddress({
        busca: "constru",
        status: "ENVIADO_AO_ERP",
        pagina: 2,
      }),
    ).toBe("/pedidos?busca=constru&status=ENVIADO_AO_ERP&pagina=2");
  });

  it("reads back the address it builds", () => {
    const filters = {
      busca: "são josé",
      status: "RASCUNHO" as const,
      pagina: 4,
    };

    const query = orderListAddress(filters).split("?")[1];

    expect(parse(query)).toEqual(filters);
  });
});
