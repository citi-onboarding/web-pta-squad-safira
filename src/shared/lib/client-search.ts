import Fuse from "fuse.js";

// What the search reads of a client: the portfolio of GET /clientes, or any
// list with the same three fields.
export type SearchableClient = {
  razaoSocial: string;
  codigoErp: string;
  cnpj: string;
};

// Company name order, like the API: Portuguese rules, accents and letter case
// ignored, the code breaking ties between equal names.
const collator = new Intl.Collator("pt-BR", { sensitivity: "base" });

function byName(a: SearchableClient, b: SearchableClient) {
  return (
    collator.compare(a.razaoSocial, b.razaoSocial) ||
    a.codigoErp.localeCompare(b.codigoErp)
  );
}

// "C0059", "c005": letters then digits, like the ERP codes.
const CODE = /^[a-z]{1,2}\d+$/i;
// Only digits and CNPJ punctuation, with at least one digit: a CNPJ, or the
// digits of a code.
const DIGITS_ONLY = /^(?=.*\d)[\d./\-\s]+$/;
// Fewer digits than this match too many CNPJs to mean one (prototype 3.2).
const MIN_CNPJ_DIGITS = 3;
// "S.A.", "S/A", "S. A." and "SA" are the same company type.
const SOCIEDADE_ANONIMA = /\bs\s*[./]\s*a\b\.?/g;

// How far a name may be from the term and still be listed (0 is equal, 1 is
// anything). Tuned with the 122 clients of the tests: low enough that
// "xyzwq" lists nothing, high enough for a wrong or missing letter in each
// word.
const THRESHOLD = 0.35;

// Accents and letter case ignored, and "S.A." written one way.
function normalize(text: string) {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(SOCIEDADE_ANONIMA, "sa");
}

export function createClientSearch<T extends SearchableClient>(
  customers: readonly T[],
): (term: string) => T[] {
  const inNameOrder = [...customers].sort(byName);
  const normalizedName = new Map(
    inNameOrder.map((customer) => [customer, normalize(customer.razaoSocial)]),
  );
  const names = new Fuse(inNameOrder, {
    keys: [
      {
        name: "razaoSocial",
        getFn: (customer) =>
          normalizedName.get(customer) ?? normalize(customer.razaoSocial),
      },
    ],
    // The word may be anywhere in the name ("jaçanã" in "Comercial Jaçanã").
    ignoreLocation: true,
    includeScore: true,
    threshold: THRESHOLD,
    // Each word of the term is looked for on its own and all must be found,
    // so the order of the words does not matter and more words narrow the list.
    useTokenSearch: true,
    tokenMatch: "all",
  });

  return (rawTerm) => {
    const term = rawTerm.trim();
    if (term === "") {
      return inNameOrder;
    }

    if (CODE.test(term)) {
      const code = term.toLowerCase();
      return inNameOrder.filter((customer) =>
        customer.codigoErp.toLowerCase().includes(code),
      );
    }

    if (DIGITS_ONLY.test(term)) {
      const digits = term.replace(/\D/g, "");
      const byCode = inNameOrder.filter((customer) =>
        customer.codigoErp.includes(digits),
      );
      const byCnpj =
        digits.length >= MIN_CNPJ_DIGITS
          ? inNameOrder.filter((customer) => customer.cnpj.includes(digits))
          : [];
      return [...new Set([...byCode, ...byCnpj])];
    }

    const normalized = normalize(term);
    // Punctuation alone ("-", "/") says nothing about a client.
    if (!/[\p{L}\p{N}]/u.test(normalized)) {
      return [];
    }

    // Names that contain the term as typed come first, in name order; then
    // the ones that only resemble it, closest first.
    const containing = inNameOrder.filter((customer) =>
      normalizedName.get(customer)?.includes(normalized),
    );
    const resembling = names
      .search(normalized)
      .map((result) => result.item)
      .filter((customer) => !containing.includes(customer));
    return [...containing, ...resembling];
  };
}
