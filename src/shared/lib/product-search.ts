import Fuse from "fuse.js";

// What the search reads of a product.
export type SearchableProduct = { codigoErp: string; descricao: string };

const THRESHOLD = 0.35;
const CODE = /^(?:[a-z]+[-_]?)?\d[\d./-]*$/i;

function normalize(text: string) {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

export function createProductSearch<T extends SearchableProduct>(
  products: readonly T[],
) {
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

  return (rawTerm: string): T[] => {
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
