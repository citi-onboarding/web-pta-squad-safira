import { z } from "zod";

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

export function coveredSellerName(
  coverages: readonly ActiveSubstitution[],
  codigoVendedor: string,
): string | undefined {
  void coverages;
  void codigoVendedor;
  return undefined;
}

export function coverageNotice(coverage: ActiveSubstitution): string {
  void coverage;
  return "";
}

export function portfolioLabel(vendedorNome: string): string {
  void vendedorNome;
  return "";
}
