import { cn } from "@/shared/lib/cn";
import {
  coveredSellerName,
  portfolioLabel,
} from "@/shared/lib/portfolio-coverage";
import type { ActiveSubstitution } from "@/shared/lib/portfolio-coverage";

type PortfolioLabelProps = {
  // The portfolios the signed-in salesperson covers today.
  coverages: readonly ActiveSubstitution[];
  // The salesperson code of the client or order shown.
  codigoVendedor: string;
  className?: string;
};

// "Carteira de {nome}" on a client or order of a covered portfolio (S3T18),
// with the look of a tinted chip (DESIGN.md, "Status chip"). Nothing for the
// salesperson's own.
export function PortfolioLabel({
  coverages,
  codigoVendedor,
  className,
}: PortfolioLabelProps) {
  const name = coveredSellerName(coverages, codigoVendedor);

  return name === undefined ? null : (
    <span
      className={cn(
        "inline-flex min-h-6 items-center rounded-tile border border-highlight bg-highlight px-2 py-0.5 text-caption font-semibold text-highlight-fg",
        className,
      )}
    >
      {portfolioLabel(name)}
    </span>
  );
}
