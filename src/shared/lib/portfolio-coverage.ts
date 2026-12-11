import { z } from "zod";

import { formatDate } from "./format-date";

// One entry of `substituicoesEmVigor` of GET /auth/me (S3T18), copied from
// openapi.json of backend-pta-squad-safira develop, commit 4c309d0 (PRs #71
// and #72). Keep in sync with it.
export const activeSubstitutionSchema = z.object({
  id: z.uuid(),
  vendedorNome: z.string(),
  codigoVendedor: z.string(),
  // Last day, included.
  fim: z.iso.date(),
});

export type ActiveSubstitution = z.infer<typeof activeSubstitutionSchema>;

// The covered salesperson who owns this ERP code, if any.
export function coveredSellerName(
  coverages: readonly ActiveSubstitution[],
  codigoVendedor: string,
): string | undefined {
  return coverages.find((each) => each.codigoVendedor === codigoVendedor)
    ?.vendedorNome;
}

// The texts of the S3T18 card.
export function coverageNotice({ vendedorNome, fim }: ActiveSubstitution) {
  return `Você está cobrindo a carteira de ${vendedorNome} até ${formatDate(fim)}.`;
}

export function portfolioLabel(vendedorNome: string): string {
  return `Carteira de ${vendedorNome}`;
}
