import Fuse from "fuse.js";

import type { ProductListItem } from "../types/orders";

const THRESHOLD = 0.35;
const CODE = /^(?:[a-z]+[-_]?)?\d[\d./-]*$/i;

function normalize(text: string) {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

export function createProductSearch(products: readonly ProductListItem[]) {
  const entries = products.map((product) => ({
    product,
    code: normalize(product.codigoErp),
    description: normalize(product.descricao),
  }));
  const descriptions = new Fuse(entries, {
    keys: ["description"],
    threshold: THRESHOLD,
    ignoreLocation: true,
    useTokenSearch: true,
    tokenMatch: "all",
  });

  return (rawTerm: string): ProductListItem[] => {
    const term = normalize(rawTerm.trim());
    if (!/[\p{L}\p{N}]/u.test(term)) {
      return [];
    }

    const literal = entries.filter(
      (entry) => entry.code.includes(term) || entry.description.includes(term),
    );
    if (CODE.test(term)) {
      return literal.map(({ product }) => product);
    }

    const matches = new Set([
      ...literal,
      ...descriptions.search(term).map(({ item }) => item),
    ]);
    return [...matches].map(({ product }) => product);
  };
}
