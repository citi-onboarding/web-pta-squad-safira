import Fuse from "fuse.js";

import type { CustomerListItem } from "../types/customer";

// Company name order, like the API: Portuguese rules, accents and letter case
// ignored, the code breaking ties between equal names.
const collator = new Intl.Collator("pt-BR", { sensitivity: "base" });

function byName(a: CustomerListItem, b: CustomerListItem) {
  return (
    collator.compare(a.razaoSocial, b.razaoSocial) ||
    a.codigoErp.localeCompare(b.codigoErp)
  );
}

// "C0059", "c005": letters then digits, like the ERP codes.
const CODE = /^[a-z]{1,2}\d+$/i;
// Only digits and CNPJ punctuation: a CNPJ, or the digits of a code.
const DIGITS_ONLY = /^[\d./\-\s]+$/;
// Fewer digits than this match too many CNPJs to mean one (prototype 3.2).
const MIN_CNPJ_DIGITS = 3;

// How far a name may be from the term and still be listed (0 is equal, 1 is
// anything). Tuned with the 122 clients of the system in the tests: low
// enough that "xyzwq" lists nothing, high enough for a wrong or missing
// letter in each word.
const THRESHOLD = 0.35;

function fold(text: string) {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

export function createCustomerSearch(
  customers: readonly CustomerListItem[],
): (term: string) => CustomerListItem[] {
  const inNameOrder = [...customers].sort(byName);
  const names = new Fuse(inNameOrder, {
    keys: ["razaoSocial"],
    ignoreDiacritics: true,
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

    // Names that contain the term as typed come first, in name order; then
    // the ones that only resemble it, closest first.
    const folded = fold(term);
    const containing = inNameOrder.filter((customer) =>
      fold(customer.razaoSocial).includes(folded),
    );
    const resembling = names
      .search(term)
      .map((result) => result.item)
      .filter((customer) => !containing.includes(customer));
    return [...containing, ...resembling];
  };
}
