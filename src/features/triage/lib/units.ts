// The same equivalences as the server's order review
// (backend, modules/triage/order-review.ts). Keep in sync with it.
const unitAliases: Readonly<Record<string, string>> = {
  UND: "UN",
  UNID: "UN",
  UNIDADE: "UN",
  UNIDADES: "UN",
  PC: "UN",
  PECA: "UN",
  PECAS: "UN",
  MT: "M",
  MTS: "M",
  METRO: "M",
  METROS: "M",
  ROLO: "RL",
  ROLOS: "RL",
  CAIXA: "CX",
  CAIXAS: "CX",
};

function normalizeUnit(unit: string | null): string | null {
  const normalized = unit
    ?.normalize("NFD")
    .replace(/[\p{M}.]/gu, "")
    .trim()
    .toUpperCase();
  return normalized ? (unitAliases[normalized] ?? normalized) : null;
}

export function sameUnit(documentUnit: string | null, unit: string): boolean {
  const normalized = normalizeUnit(documentUnit);
  return normalized !== null && normalized === normalizeUnit(unit);
}
