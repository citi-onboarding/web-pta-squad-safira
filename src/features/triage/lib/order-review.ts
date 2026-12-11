import { formatMoney } from "@/shared/lib/format-money";

import {
  CLIENT_BLOCKED,
  CLIENT_INACTIVE,
  NEED_CLIENT,
  NO_ITEMS_LEFT,
  REVIEW_ITEMS,
  TOO_MANY_LINES,
  inactiveProduct,
  otherPortfolio,
  quantityAboveLimit,
  totalAboveLimit,
} from "../types/triage-messages";
import { sameUnit } from "./units";
import type {
  OrderLine,
  TriageOrder,
  TriageOrderItem,
  TriageResult,
} from "../types/triage";

// A product chosen for an item without a match.
export type ChosenProduct = {
  id: string;
  codigoErp: string;
  descricao: string;
  unidade: string;
  precoTabelaCentavos: number;
};

// What the person did with an item still to review. Checked items need
// nothing, so they have no review.
export type ItemReview =
  | { kind: "product"; produto: ChosenProduct; quantidade: string }
  | { kind: "quantity"; quantidade: string }
  | { kind: "sum" }
  | { kind: "removed" };

// The reviews by item, keyed by the item's document lines (`itemKey`), so a
// result rebuilt after a new client choice never moves a choice to another
// line.
export type ItemReviews = Partial<Record<string, ItemReview>>;

// The item's document lines, plus its occurrence when an earlier item of
// `items` printed the same lines, so two equal lines keep their own review.
export function itemKey(
  item: TriageOrderItem,
  items: readonly TriageOrderItem[] = [],
): string {
  const lines = item.trechos.join("\n");
  const index = items.indexOf(item);
  const earlier = items
    .slice(0, Math.max(index, 0))
    .filter((other) => other.trechos.join("\n") === lines).length;
  return earlier === 0 ? lines : `${lines}\n#${String(earlier + 1)}`;
}

const MAX_QUANTITY = 9999;
// The order screen's limit of lines (US-005).
const MAX_LINES = 50;

// A whole quantity from 1 to 9999 (RN-06), or null.
export function parseQuantity(text: string): number | null {
  const trimmed = text.trim();
  if (!/^\d+$/.test(trimmed)) {
    return null;
  }
  const quantity = Number(trimmed);
  return quantity >= 1 && quantity <= MAX_QUANTITY ? quantity : null;
}

// The product the person chose, or else the one the server matched.
export function productOf(
  item: TriageOrderItem,
  review: ItemReview | undefined,
) {
  return review?.kind === "product" ? review.produto : item.produto;
}

function hasValidQuantity(review: ItemReview | undefined): boolean {
  return (
    review?.kind === "quantity" && parseQuantity(review.quantidade) !== null
  );
}

export function isPending(
  item: TriageOrderItem,
  review: ItemReview | undefined,
): boolean {
  switch (item.situacao) {
    case "CONFERIDO":
      return false;
    case "REVISAR_UNIDADE":
      // An inactive product cannot go into the order (RN-04): the item takes
      // another product or is removed, like an unmatched one.
      if (item.produto?.ativo !== false) {
        return !hasValidQuantity(review);
      }
      return isPendingChoice(review);
    case "CONFIRMAR_SOMA":
      return !(review?.kind === "sum" || hasValidQuantity(review));
    case "SEM_CORRESPONDENCIA":
      return isPendingChoice(review);
  }
}

function isPendingChoice(review: ItemReview | undefined): boolean {
  return !(
    review?.kind === "removed" ||
    (review?.kind === "product" && parseQuantity(review.quantidade) !== null)
  );
}

export function pendingCount(
  items: readonly TriageOrderItem[],
  reviews: ItemReviews,
): number {
  return items.filter((item) => isPending(item, reviews[itemKey(item, items)]))
    .length;
}

// Why "Confirmar e montar o pedido" is disabled, the first reason that
// applies; null when it may be confirmed. The server checks it all again.
export function confirmBlock(
  result: TriageResult,
  reviews: ItemReviews,
): string | null {
  const { cliente } = result;
  if (cliente === null) {
    return NEED_CLIENT;
  }
  if (cliente.status === "BLOQUEADO") {
    return CLIENT_BLOCKED;
  }
  if (cliente.status === "INATIVO") {
    return CLIENT_INACTIVE;
  }
  if (!cliente.naCarteira) {
    return otherPortfolio(cliente.codigoVendedor);
  }
  const items = result.pedido?.itens ?? [];
  if (pendingCount(items, reviews) > 0) {
    return REVIEW_ITEMS;
  }
  // RN-04: the server refuses an inactive product, but only after the
  // document is confirmed, so the page refuses it first.
  for (const item of items) {
    const review = reviews[itemKey(item, items)];
    const product = productOf(item, review);
    // A chosen product comes from the catalog, which lists only active ones.
    if (
      lineOf(item, review) !== null &&
      product !== null &&
      "ativo" in product &&
      !product.ativo
    ) {
      return inactiveProduct(product.codigoErp);
    }
  }
  // The server refuses these lines only after the document is confirmed, so
  // the page refuses them first (design, "Review state in the page").
  const lines = reviewedLines(items, reviews);
  if (lines.length === 0) {
    return NO_ITEMS_LEFT;
  }
  const oversized = lines.find((line) => line.quantidade > MAX_QUANTITY);
  if (oversized) {
    return quantityAboveLimit(codeOf(items, reviews, oversized.produtoId));
  }
  return lines.length > MAX_LINES ? TOO_MANY_LINES : null;
}

// The ERP code of a product of the review, for the person to find it.
function codeOf(
  items: readonly TriageOrderItem[],
  reviews: ItemReviews,
  produtoId: string,
): string {
  for (const item of items) {
    const review = reviews[itemKey(item, items)];
    if (review?.kind === "product" && review.produto.id === produtoId) {
      return review.produto.codigoErp;
    }
    if (item.produto?.id === produtoId) {
      return item.produto.codigoErp;
    }
  }
  return produtoId;
}

function lineOf(
  item: TriageOrderItem,
  review: ItemReview | undefined,
): OrderLine | null {
  if (review?.kind === "removed") {
    return null;
  }
  if (review?.kind === "product") {
    const quantity = parseQuantity(review.quantidade);
    return quantity === null
      ? null
      : { produtoId: review.produto.id, quantidade: quantity };
  }
  if (item.produto === null) {
    return null;
  }
  const quantity =
    review?.kind === "quantity"
      ? parseQuantity(review.quantidade)
      : item.quantidade;
  return quantity === null
    ? null
    : { produtoId: item.produto.id, quantidade: quantity };
}

// The items to copy into the draft: each kept item's product and quantity,
// with the items of the same product added together, in the document's order.
export function reviewedLines(
  items: readonly TriageOrderItem[],
  reviews: ItemReviews,
): OrderLine[] {
  const byProduct = new Map<string, number>();
  for (const item of items) {
    const line = lineOf(item, reviews[itemKey(item, items)]);
    if (line !== null) {
      byProduct.set(
        line.produtoId,
        (byProduct.get(line.produtoId) ?? 0) + line.quantidade,
      );
    }
  }
  return [...byProduct].map(([produtoId, quantidade]) => ({
    produtoId,
    quantidade,
  }));
}

// The order at the ERP price as reviewed so far: each kept line's quantity
// times its product's table price. It follows the review, like the
// prototype, so it describes the same order as the document total.
export function erpTotal(
  items: readonly TriageOrderItem[],
  reviews: ItemReviews,
): number {
  return items.reduce((total, item) => {
    const review = reviews[itemKey(item, items)];
    const line = lineOf(item, review);
    const product = productOf(item, review);
    return line === null || product === null
      ? total
      : total + line.quantidade * product.precoTabelaCentavos;
  }, 0);
}

// The order's alerts with the total-above-limit one recomputed from the
// reviewed ERP total, so it describes the order the page shows (follow-up of
// the PM review of #46). The server computed it before the review.
export function orderAlerts(
  order: TriageOrder,
  reviews: ItemReviews,
): TriageOrder["alertas"] {
  const others = order.alertas.filter(
    ({ categoria }) => categoria !== "TOTAL_ACIMA_DO_LIMITE",
  );
  const limit = order.limiteDisponivelCentavos;
  const total = erpTotal(order.itens, reviews);
  if (limit === null || total <= limit) {
    return others;
  }
  return [
    ...others,
    {
      categoria: "TOTAL_ACIMA_DO_LIMITE",
      posicao: null,
      detalhe: totalAboveLimit(formatMoney(total), formatMoney(limit)),
    },
  ];
}

// Document price minus ERP price, in cents; null when they cannot be compared.
export function priceDifference(
  item: TriageOrderItem,
  product: { unidade: string; precoTabelaCentavos: number },
): number | null {
  return item.precoNoDocumentoCentavos !== null &&
    sameUnit(item.unidadeNoDocumento, product.unidade)
    ? item.precoNoDocumentoCentavos - product.precoTabelaCentavos
    : null;
}

// The item's checked quantity at the document price; null while the item is
// pending, merges document lines, or its price cannot be compared.
function sumOfLines(
  lines: NonNullable<TriageOrderItem["linhas"]>,
  unit: string,
): number | null {
  let total = 0;
  for (const {
    precoNoDocumentoCentavos,
    quantidade,
    unidadeNoDocumento,
  } of lines) {
    if (
      precoNoDocumentoCentavos === null ||
      !sameUnit(unidadeNoDocumento, unit)
    ) {
      return null;
    }
    total += precoNoDocumentoCentavos * quantidade;
  }
  return Math.round(total);
}

function documentLineTotal(
  item: TriageOrderItem,
  review: ItemReview | undefined,
): number | null {
  const product = productOf(item, review);
  const line = isPending(item, review) ? null : lineOf(item, review);
  const price = item.precoNoDocumentoCentavos;
  // A confirmed sum counts each document line at its own printed price, when
  // the server sends the lines in the product's unit (backend #80).
  if (item.trechos.length > 1) {
    return review?.kind === "sum" && product !== null && item.linhas
      ? sumOfLines(item.linhas, product.unidade)
      : null;
  }
  if (
    product === null ||
    line === null ||
    price === null ||
    priceDifference(item, product) === null
  ) {
    return null;
  }
  return price * line.quantidade;
}

export function documentTotal(
  items: readonly TriageOrderItem[],
  reviews: ItemReviews,
): { totalCentavos: number; leftOut: number } {
  const lineTotals = items
    .map((item) => ({ item, review: reviews[itemKey(item, items)] }))
    .filter(({ review }) => review?.kind !== "removed")
    .map(({ item, review }) => documentLineTotal(item, review));
  const compared = lineTotals.filter((total) => total !== null);
  return {
    totalCentavos: compared.reduce((sum, total) => sum + total, 0),
    leftOut: lineTotals.length - compared.length,
  };
}
