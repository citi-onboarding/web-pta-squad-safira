import { describe, expect, it } from "vitest";

import {
  confirmBlock,
  isPending,
  itemKey,
  parseQuantity,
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
} from "./triage-test-data";

const [checked, unitMismatch, merged, unmatched] = ITEMS_OF_EACH_STATUS;
const LAMP = {
  id: LAMP_ID,
  codigoErp: "P4004",
  descricao: "Luminária hermética LED 36 W",
  unidade: "UN",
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
