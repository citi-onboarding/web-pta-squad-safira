import { describe, expect, it } from "vitest";

import {
  confirmBlock,
  documentTotal,
  erpTotal,
  isPending,
  itemKey,
  orderAlerts,
  parseQuantity,
  priceDifference,
  reviewedLines,
} from "../lib/order-review";
import type { ItemReviews } from "../lib/order-review";
import { uploadFileProblem } from "../lib/upload-file";
import {
  BREAKER,
  CABLE,
  ITEMS_OF_EACH_STATUS,
  LAMP_ID,
  SOCKET,
  chosenClient,
  orderByNameResult,
  orderItem,
  orderResult,
  pdfFile,
  triageOrder,
} from "./triage-test-data";

const [checked, unitMismatch, merged, unmatched] = ITEMS_OF_EACH_STATUS;
const LAMP = {
  id: LAMP_ID,
  codigoErp: "P4004",
  descricao: "Luminária hermética LED 36 W",
  unidade: "UN",
  precoTabelaCentavos: 8_990,
};

// Every pending item of ITEMS_OF_EACH_STATUS resolved.
const ALL_RESOLVED: ItemReviews = {
  [itemKey(unitMismatch)]: { kind: "quantity", quantidade: "3" },
  [itemKey(merged)]: { kind: "sum" },
  [itemKey(unmatched)]: { kind: "product", produto: LAMP, quantidade: "4" },
};

describe("parseQuantity", () => {
  it.each([
    ["1", 1],
    [" 9999 ", 9999],
  ])("reads %j as %d", (text, quantity) => {
    expect(parseQuantity(text)).toBe(quantity);
  });

  it.each(["", "0", "10000", "2,5", "-1", "abc"])("refuses %j", (text) => {
    expect(parseQuantity(text)).toBeNull();
  });
});

describe("isPending", () => {
  it("never holds a checked item", () => {
    expect(isPending(checked, undefined)).toBe(false);
  });

  it("holds a unit mismatch until a valid quantity is typed", () => {
    expect(isPending(unitMismatch, undefined)).toBe(true);
    expect(isPending(unitMismatch, { kind: "quantity", quantidade: "" })).toBe(
      true,
    );
    expect(isPending(unitMismatch, { kind: "quantity", quantidade: "3" })).toBe(
      false,
    );
  });

  it("holds a merged item until the sum is confirmed", () => {
    expect(isPending(merged, undefined)).toBe(true);
    expect(isPending(merged, { kind: "sum" })).toBe(false);
  });

  it("holds an unmatched item until a product and a quantity, or its removal", () => {
    expect(isPending(unmatched, undefined)).toBe(true);
    expect(
      isPending(unmatched, { kind: "product", produto: LAMP, quantidade: "" }),
    ).toBe(true);
    expect(
      isPending(unmatched, { kind: "product", produto: LAMP, quantidade: "4" }),
    ).toBe(false);
    expect(isPending(unmatched, { kind: "removed" })).toBe(false);
  });
});

describe("inactive product on a unit mismatch", () => {
  const inactive = {
    ...unitMismatch,
    produto: { ...unitMismatch.produto!, ativo: false },
  };

  it("holds it even with a quantity typed", () => {
    expect(isPending(inactive, { kind: "quantity", quantidade: "3" })).toBe(
      true,
    );
  });

  it("frees it with another product and a quantity, or its removal", () => {
    expect(
      isPending(inactive, { kind: "product", produto: LAMP, quantidade: "3" }),
    ).toBe(false);
    expect(isPending(inactive, { kind: "removed" })).toBe(false);
  });
});

describe("itemKey", () => {
  it("tells apart two items with the same document lines", () => {
    const first = orderItem({
      posicao: 0,
      trechos: ["4 UN Luminária"],
      produto: null,
      quantidade: null,
      situacao: "SEM_CORRESPONDENCIA",
    });
    const second = { ...first, posicao: 1 };
    const items = [first, second];

    expect(itemKey(first, items)).not.toBe(itemKey(second, items));
    expect(itemKey(first, items)).toBe(itemKey(first));
  });
});

describe("confirmBlock", () => {
  it("allows a pending order with every item resolved", () => {
    expect(confirmBlock(orderResult(), ALL_RESOLVED)).toBeNull();
  });

  it.each([
    ["no client", orderByNameResult(), "Escolha o cliente para continuar."],
    [
      "a blocked client",
      orderResult({
        cliente: chosenClient(undefined, { status: "BLOQUEADO" }),
      }),
      "Cliente bloqueado: não é possível montar pedido.",
    ],
    [
      "an inactive client",
      orderResult({ cliente: chosenClient(undefined, { status: "INATIVO" }) }),
      "Cliente inativo: não é possível montar pedido.",
    ],
    [
      "a client of another portfolio",
      orderResult({ cliente: chosenClient(undefined, { naCarteira: false }) }),
      "Este cliente é da carteira de Patrícia Lins. Só o vendedor da carteira ou a gerente monta o pedido.",
    ],
  ])("gives the reason for %s", (_, result, reason) => {
    expect(confirmBlock(result, ALL_RESOLVED)).toBe(reason);
  });

  // RN-04: the server refuses it too, but only after the confirmation.
  it("refuses a kept line with an inactive product", () => {
    const inactive = {
      ...checked!,
      produto: { ...checked!.produto!, ativo: false },
    };
    const result = orderResult({
      pedido: triageOrder({
        itens: [inactive, unitMismatch!, merged!, unmatched!],
      }),
    });

    expect(confirmBlock(result, ALL_RESOLVED)).toBe(
      `O produto ${inactive.produto.codigoErp} está inativo no ERP. Escolha outro produto ou tire o item.`,
    );
  });

  it("asks to review the items still pending", () => {
    expect(confirmBlock(orderResult(), {})).toBe(
      "Revise os itens marcados para continuar.",
    );
  });

  it("refuses a product that adds up to more than 9999", () => {
    const a = orderItem({
      posicao: 4,
      trechos: ["6000 luminárias"],
      produto: null,
      quantidade: null,
      situacao: "SEM_CORRESPONDENCIA",
    });
    const b = orderItem({ ...a, posicao: 5, trechos: ["5000 luminárias"] });
    const result = orderResult({
      pedido: { ...orderResult().pedido!, itens: [a, b] },
    });

    expect(
      confirmBlock(result, {
        [itemKey(a)]: { kind: "product", produto: LAMP, quantidade: "6000" },
        [itemKey(b)]: { kind: "product", produto: LAMP, quantidade: "5000" },
      }),
    ).toBe(
      "A quantidade de P4004 passa de 9999. Ajuste os itens desse produto.",
    );
  });

  it("refuses more than 50 products", () => {
    const itens = Array.from({ length: 51 }, (_, index) =>
      orderItem({
        posicao: index,
        trechos: [`linha ${String(index)}`],
        produto: {
          ...SOCKET,
          id: `70000000-0000-4000-8000-${String(index).padStart(12, "0")}`,
        },
      }),
    );
    const result = orderResult({
      pedido: { ...orderResult().pedido!, itens },
    });

    expect(confirmBlock(result, {})).toBe(
      "O pedido passa de 50 itens. Remova itens para continuar.",
    );
  });

  it("refuses an order with every item removed", () => {
    const result = orderResult({
      pedido: { ...orderResult().pedido!, itens: [unmatched] },
    });

    expect(
      confirmBlock(result, { [itemKey(unmatched)]: { kind: "removed" } }),
    ).toBe("Todos os itens foram removidos. Monte o pedido manualmente.");
  });

  it("keeps a review on its document lines, not on its position", () => {
    const moved = { ...unitMismatch, posicao: 7 };

    expect(isPending(moved, ALL_RESOLVED[itemKey(moved)])).toBe(false);
    expect(itemKey(moved)).toBe(itemKey(unitMismatch));
    expect(itemKey(merged)).not.toBe(itemKey(unitMismatch));
  });

  it("gives the client reason before the items", () => {
    expect(confirmBlock(orderByNameResult(), {})).toBe(
      "Escolha o cliente para continuar.",
    );
  });
});

describe("reviewedLines", () => {
  it("sends each kept item with its quantity", () => {
    expect(reviewedLines(ITEMS_OF_EACH_STATUS, ALL_RESOLVED)).toEqual([
      { produtoId: SOCKET.id, quantidade: 10 },
      { produtoId: CABLE.id, quantidade: 3 },
      { produtoId: BREAKER.id, quantidade: 5 },
      { produtoId: LAMP_ID, quantidade: 4 },
    ]);
  });

  it("leaves removed items out", () => {
    expect(
      reviewedLines(ITEMS_OF_EACH_STATUS, {
        ...ALL_RESOLVED,
        [itemKey(unmatched)]: { kind: "removed" },
      }),
    ).toHaveLength(3);
  });

  it("adds together items of the same product", () => {
    const another = orderItem({
      posicao: 1,
      trechos: ["luminária"],
      produto: null,
      quantidade: null,
      situacao: "SEM_CORRESPONDENCIA",
    });
    expect(
      reviewedLines([checked, another], {
        [itemKey(another)]: {
          kind: "product",
          produto: { ...SOCKET },
          quantidade: "5",
        },
      }),
    ).toEqual([{ produtoId: SOCKET.id, quantidade: 15 }]);
  });
});

describe("uploadFileProblem", () => {
  it("accepts a PDF of up to 5 MB", () => {
    expect(uploadFileProblem(pdfFile("a.pdf", 5_242_880))).toBeNull();
  });

  it("accepts a .pdf without a type from the browser", () => {
    expect(
      uploadFileProblem(new File(["%PDF"], "pedido.PDF", { type: "" })),
    ).toBeNull();
  });

  it("refuses a file above 5 MB", () => {
    expect(uploadFileProblem(pdfFile("a.pdf", 5_242_881))).toBe(
      "O arquivo passou de 5 MB. Envie um PDF de até 5 MB.",
    );
  });

  it("refuses a file that is not a PDF", () => {
    expect(
      uploadFileProblem(new File(["x"], "foto.png", { type: "image/png" })),
    ).toBe("Envie um arquivo PDF.");
  });
});

describe("adjusted sum", () => {
  it("resolves the item and sends the adjusted quantity", () => {
    const review = { kind: "quantity", quantidade: "4" } as const;

    expect(isPending(merged, review)).toBe(false);
    expect(reviewedLines([merged], { [itemKey(merged)]: review })).toEqual([
      { produtoId: BREAKER.id, quantidade: 4 },
    ]);
  });

  it.each(["", "0", "10000"])("holds the item with %j", (quantidade) => {
    expect(isPending(merged, { kind: "quantity", quantidade })).toBe(true);
  });
});

describe("priceDifference", () => {
  it.each([
    ["higher on the PDF", 1_370, 120],
    ["lower on the PDF", 1_170, -80],
    ["the same", 1_250, 0],
  ])("gives the difference when it is %s", (_, price, difference) => {
    const item = orderItem({ precoNoDocumentoCentavos: price });

    expect(priceDifference(item, SOCKET)).toBe(difference);
  });

  it("compares the units ignoring case", () => {
    const item = orderItem({
      unidadeNoDocumento: "un",
      precoNoDocumentoCentavos: 1_370,
    });

    expect(priceDifference(item, SOCKET)).toBe(120);
  });

  it.each([
    ["PC", "UN"],
    ["UND", "UN"],
    ["unid.", "UN"],
    ["Unidade", "UN"],
    ["UNIDADES", "UN"],
    ["peça", "UN"],
    ["PECAS", "UN"],
    ["mt", "M"],
    ["MTS", "M"],
    ["metro", "M"],
    ["metros", "M"],
    ["rolo", "RL"],
    ["ROLOS", "RL"],
    ["caixa", "CX"],
    ["CAIXAS", "CX"],
  ])("compares %s with %s as the same unit", (documentUnit, unidade) => {
    const item = orderItem({
      unidadeNoDocumento: documentUnit,
      precoNoDocumentoCentavos: 1_370,
    });

    expect(priceDifference(item, { ...SOCKET, unidade })).toBe(120);
  });

  it.each([
    ["there is no document price", { precoNoDocumentoCentavos: null }],
    [
      "the unit differs",
      { unidadeNoDocumento: "M", precoNoDocumentoCentavos: 200 },
    ],
    [
      "the document has no unit",
      { unidadeNoDocumento: null, precoNoDocumentoCentavos: 200 },
    ],
  ])("gives none when %s", (_, overrides) => {
    expect(priceDifference(orderItem(overrides), SOCKET)).toBeNull();
  });
});

// Like the prototype: the ERP total follows the review (PM review of #46).
describe("erpTotal", () => {
  it("prices the lines read so far at the ERP price", () => {
    // Socket 10 × R$ 12,50 + breaker sum 5 × R$ 23,90; the cable and the
    // unmatched item have no quantity or product yet.
    expect(erpTotal(ITEMS_OF_EACH_STATUS, {})).toBe(24_450);
  });

  it("follows every resolved item, with the product the person chose", () => {
    // + cable 3 × R$ 289,00 + lamp 4 × R$ 89,90.
    expect(erpTotal(ITEMS_OF_EACH_STATUS, ALL_RESOLVED)).toBe(147_110);
  });

  it("follows an adjusted sum", () => {
    expect(
      erpTotal(ITEMS_OF_EACH_STATUS, {
        [itemKey(merged)]: { kind: "quantity", quantidade: "4" },
      }),
    ).toBe(22_060);
  });

  it("leaves out a removed item and an invalid quantity", () => {
    expect(
      erpTotal(ITEMS_OF_EACH_STATUS, {
        [itemKey(checked)]: { kind: "removed" },
        [itemKey(unitMismatch)]: { kind: "quantity", quantidade: "2,5" },
      }),
    ).toBe(11_950);
  });
});

// Follow-up of the PM review of #46: the alert follows the reviewed total.
describe("orderAlerts", () => {
  const above = {
    categoria: "TOTAL_ACIMA_DO_LIMITE" as const,
    posicao: null,
    detalhe: "O total de R$ 9.999,00 supera o limite disponível de R$ 1,00.",
  };
  const overdue = {
    categoria: "TITULOS_VENCIDOS" as const,
    posicao: null,
    detalhe: "O cliente tem 1 título vencido.",
  };

  it("raises the alert when the reviewed total passes the limit", () => {
    const order = triageOrder({
      itens: ITEMS_OF_EACH_STATUS,
      limiteDisponivelCentavos: 100_000,
      alertas: [overdue],
    });

    // Intl writes a no-break space after "R$".
    const alerts = orderAlerts(order, ALL_RESOLVED).map((alert) => ({
      ...alert,
      detalhe: alert.detalhe.replaceAll("\u00a0", " "),
    }));
    expect(alerts).toEqual([
      overdue,
      {
        categoria: "TOTAL_ACIMA_DO_LIMITE",
        posicao: null,
        detalhe:
          "O total de R$ 1.471,10 supera o limite disponível de R$ 1.000,00.",
      },
    ]);
  });

  it("drops the server's alert when the reviewed total is under the limit", () => {
    const order = triageOrder({
      itens: ITEMS_OF_EACH_STATUS,
      limiteDisponivelCentavos: 100_000,
      alertas: [above, overdue],
    });

    expect(orderAlerts(order, {})).toEqual([overdue]);
  });

  it("shows no limit alert without an available limit", () => {
    const order = triageOrder({
      itens: ITEMS_OF_EACH_STATUS,
      limiteDisponivelCentavos: null,
      alertas: [above],
    });

    expect(orderAlerts(order, ALL_RESOLVED)).toEqual([]);
  });
});

describe("documentTotal", () => {
  const socket = orderItem({ precoNoDocumentoCentavos: 1_370 });
  const breaker = orderItem({
    posicao: 1,
    trechos: ["5 UN Disjuntor 20A"],
    produto: BREAKER,
    quantidade: 5,
    precoNoDocumentoCentavos: 2_390,
  });
  const pricedSum = { ...merged, precoNoDocumentoCentavos: 2_390 };

  it("adds the document price times the quantity of each item", () => {
    expect(documentTotal([socket, breaker], {})).toEqual({
      totalCentavos: 25_650,
      leftOut: 0,
    });
  });

  it.each([
    [
      "without a document price",
      { ...breaker, precoNoDocumentoCentavos: null },
    ],
    ["in another unit", { ...breaker, unidadeNoDocumento: "CX" }],
    [
      "without a catalog product",
      { ...unmatched, precoNoDocumentoCentavos: 1 },
    ],
    ["still pending", pricedSum],
  ])("leaves out and counts an item %s", (_, other) => {
    expect(documentTotal([socket, other], {})).toEqual({
      totalCentavos: 13_700,
      leftOut: 1,
    });
  });

  it("does not count a removed item", () => {
    expect(
      documentTotal([socket, unmatched], {
        [itemKey(unmatched)]: { kind: "removed" },
      }),
    ).toEqual({ totalCentavos: 13_700, leftOut: 0 });
  });

  // Backend #80 sends each document line of a summed item.
  const linedSum = {
    ...merged!,
    linhas: [
      {
        trecho: "3 UN Disjuntor 20A",
        quantidade: 3,
        unidadeNoDocumento: "UN",
        precoNoDocumentoCentavos: 2_500,
      },
      {
        trecho: "2 UN Disjuntor 20 A",
        quantidade: 2,
        unidadeNoDocumento: "UN",
        precoNoDocumentoCentavos: 2_300,
      },
    ],
  };

  it("counts a confirmed sum at each line's document price", () => {
    expect(
      documentTotal([socket, linedSum], {
        [itemKey(linedSum)]: { kind: "sum" },
      }),
    ).toEqual({ totalCentavos: 13_700 + 12_100, leftOut: 0 });
  });

  it.each([
    ["adjusted", { kind: "quantity", quantidade: "4" } as const, linedSum],
    [
      "confirmed, with a line without a price",
      { kind: "sum" } as const,
      {
        ...linedSum,
        linhas: [
          linedSum.linhas[0]!,
          { ...linedSum.linhas[1]!, precoNoDocumentoCentavos: null },
        ],
      },
    ],
    [
      "confirmed, with a line in another unit",
      { kind: "sum" } as const,
      {
        ...linedSum,
        linhas: [
          linedSum.linhas[0]!,
          { ...linedSum.linhas[1]!, unidadeNoDocumento: "CX" },
        ],
      },
    ],
  ])("leaves out and counts a %s sum with its lines", (_, review, item) => {
    expect(documentTotal([socket, item], { [itemKey(item)]: review })).toEqual({
      totalCentavos: 13_700,
      leftOut: 1,
    });
  });

  it.each([
    ["confirmed", { kind: "sum" } as const],
    ["adjusted", { kind: "quantity", quantidade: "4" } as const],
  ])("leaves out and counts a %s sum without its lines", (_, review) => {
    expect(
      documentTotal([socket, pricedSum], { [itemKey(pricedSum)]: review }),
    ).toEqual({ totalCentavos: 13_700, leftOut: 1 });
  });

  it("counts an item with the product the person chose", () => {
    const item = { ...unmatched, precoNoDocumentoCentavos: 9_000 };

    expect(
      documentTotal([item], {
        [itemKey(item)]: { kind: "product", produto: LAMP, quantidade: "4" },
      }),
    ).toEqual({ totalCentavos: 36_000, leftOut: 0 });
  });
});
