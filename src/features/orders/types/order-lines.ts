import { ApiError } from "@/shared/lib/api/errors";

import {
  AMOUNT_TOO_LARGE,
  INVALID_ADD_QUANTITY,
  ORDER_NOT_EDITABLE,
  SAVE_FAILED,
  TOO_MANY_LINES,
  inactiveProductMessage,
  summedMessage,
  unknownProductMessage,
} from "./order-messages";
import { orderProblemSchema } from "./orders";
import type {
  Order,
  OrderItemLine,
  OrderStatus,
  ProductListItem,
} from "./orders";

// One line as the person edits it. The quantity stays as typed, so an
// invalid value can be shown and corrected; the price is the one the search
// showed, until the server answers with its own.
export type EditableLine = {
  produtoId: string;
  codigoErp: string;
  descricao: string;
  unidade: string;
  precoTabelaCentavos: number;
  quantidade: string;
};

export type Feedback = { tone: "info" | "error"; text: string };

export const MAX_LINES = 50;

// Only a draft, or an order the credit check sent back, accepts new items
// (BACK-06); any other order shows that it no longer accepts changes.
const EDITABLE_STATUSES: readonly OrderStatus[] = [
  "RASCUNHO",
  "BLOQUEADO_POR_CREDITO",
];

export function isEditable(status: OrderStatus): boolean {
  return EDITABLE_STATUSES.includes(status);
}

// A whole number greater than zero, as typed.
export function isValidQuantity(value: string): boolean {
  return /^\d+$/.test(value.trim()) && Number(value) > 0;
}

export function linesFromOrder(order: Order): EditableLine[] {
  return order.itens.map((item) => ({
    produtoId: item.produtoId,
    codigoErp: item.codigoErp,
    descricao: item.descricao,
    unidade: item.unidade,
    precoTabelaCentavos: item.precoUnitarioCentavos,
    quantidade: String(item.quantidade),
  }));
}

export function toItemLines(lines: readonly EditableLine[]): OrderItemLine[] {
  return lines.map((line) => ({
    produtoId: line.produtoId,
    quantidade: Number(line.quantidade),
  }));
}

type AddOutcome = {
  lines: EditableLine[];
  feedback: Feedback | null;
  result: "added" | "summed" | "refused";
};

// Adds a product from the search: refuses an invalid quantity, sums a
// product already in the order (RN-06), and refuses a new line beyond 50.
export function addProduct(
  lines: readonly EditableLine[],
  product: ProductListItem,
  quantityText: string,
): AddOutcome {
  if (!isValidQuantity(quantityText)) {
    return {
      lines: [...lines],
      feedback: { tone: "error", text: INVALID_ADD_QUANTITY },
      result: "refused",
    };
  }

  const quantity = Number(quantityText);
  const existing = lines.find((line) => line.produtoId === product.id);
  if (existing) {
    const summed = (Number(existing.quantidade) || 0) + quantity;
    return {
      lines: lines.map((line) =>
        line === existing ? { ...line, quantidade: String(summed) } : line,
      ),
      feedback: {
        tone: "info",
        text: summedMessage(product.codigoErp, summed),
      },
      result: "summed",
    };
  }

  if (lines.length >= MAX_LINES) {
    return {
      lines: [...lines],
      feedback: { tone: "error", text: TOO_MANY_LINES },
      result: "refused",
    };
  }

  return {
    lines: [
      ...lines,
      {
        produtoId: product.id,
        codigoErp: product.codigoErp,
        descricao: product.descricao,
        unidade: product.unidade,
        precoTabelaCentavos: product.precoTabelaCentavos,
        quantidade: String(quantity),
      },
    ],
    feedback: null,
    result: "added",
  };
}

export type SaveError = { text: string; canRetry: boolean };

// The text of a failed save, from the code of the API's problem.
export function saveErrorFor(
  error: unknown,
  lines: readonly EditableLine[],
): SaveError {
  const problem =
    error instanceof ApiError ? orderProblemSchema.safeParse(error.body) : null;
  if (!problem?.success) {
    return { text: SAVE_FAILED, canRetry: true };
  }

  const code =
    lines.find((line) => line.produtoId === problem.data.produtoId)
      ?.codigoErp ?? "";
  switch (problem.data.codigo) {
    case "PRODUTO_INATIVO":
      return { text: inactiveProductMessage(code), canRetry: false };
    case "PRODUTO_NAO_ENCONTRADO":
      return { text: unknownProductMessage(code), canRetry: false };
    case "VALOR_ACIMA_DO_PERMITIDO":
      return { text: AMOUNT_TOO_LARGE, canRetry: false };
    case "STATUS_NAO_EDITAVEL":
      return { text: ORDER_NOT_EDITABLE, canRetry: false };
    default:
      return { text: SAVE_FAILED, canRetry: true };
  }
}
