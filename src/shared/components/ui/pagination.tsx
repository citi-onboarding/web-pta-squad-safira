import { ChevronLeft, ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";

import { cn } from "@/shared/lib/cn";

type PaginationProps = {
  page: number;
  pageCount: number;
  // The address of a page, so each page can be reloaded, shared and reached
  // with the browser back button.
  hrefFor: (page: number) => string;
  className?: string;
};

type PageSlot = number | "gap";

// Up to 7 pages every number fits. Past that: the first and the last pages,
// the current one and its neighbours, and "…" for each run of skipped pages.
// A run of a single page shows that page instead, since "…" takes as much
// room and says less.
function pageSlots(page: number, pageCount: number): PageSlot[] {
  if (pageCount <= 7) {
    return Array.from({ length: pageCount }, (_, index) => index + 1);
  }

  const shown = new Set([1, pageCount, page - 1, page, page + 1]);
  const pages = [...shown]
    .filter((number) => number >= 1 && number <= pageCount)
    .sort((a, b) => a - b);

  const slots: PageSlot[] = [];
  for (const number of pages) {
    const previous = slots.at(-1);
    if (typeof previous === "number") {
      if (number - previous === 2) {
        slots.push(previous + 1);
      } else if (number - previous > 2) {
        slots.push("gap");
      }
    }
    slots.push(number);
  }
  return slots;
}

const ITEM =
  "inline-flex h-10 min-w-10 items-center justify-center gap-1 rounded-tile px-3 text-body font-medium tabular-nums";

function StepLink({
  to,
  children,
}: {
  to: string | null;
  children: ReactNode;
}) {
  // At the ends the step stays in place, so the pages do not shift, and says
  // it is not available instead of disappearing.
  if (to === null) {
    return (
      <span aria-disabled="true" className={cn(ITEM, "text-disabled-fg")}>
        {children}
      </span>
    );
  }

  return (
    <Link
      to={to}
      className={cn(
        ITEM,
        "text-primary transition-colors hover:bg-highlight/40 dark:text-foreground",
      )}
    >
      {children}
    </Link>
  );
}

// The pagination of every list that may not fit one page (DESIGN.md,
// "Pagination"). Pages are links, not buttons: each one is an address.
export function Pagination({
  page,
  pageCount,
  hrefFor,
  className,
}: PaginationProps) {
  if (pageCount <= 1) {
    return null;
  }

  return (
    <nav
      aria-label="Paginação"
      className={cn(
        "flex items-center justify-between gap-2 md:justify-start",
        className,
      )}
    >
      <StepLink to={page > 1 ? hrefFor(page - 1) : null}>
        <ChevronLeft aria-hidden="true" className="size-4" />
        Anterior
      </StepLink>

      <ol className="hidden items-center gap-1 md:flex">
        {pageSlots(page, pageCount).map((slot, index) =>
          slot === "gap" ? (
            <li
              // Two gaps never sit next to each other, so the position names them.
              key={`gap-${String(index)}`}
              aria-hidden="true"
              className={cn(ITEM, "px-1 text-muted")}
            >
              …
            </li>
          ) : (
            <li key={slot}>
              <Link
                to={hrefFor(slot)}
                aria-label={`Página ${String(slot)}`}
                aria-current={slot === page ? "page" : undefined}
                className={cn(
                  ITEM,
                  slot === page
                    ? "bg-primary font-semibold text-primary-fg"
                    : "border text-foreground transition-colors hover:bg-highlight/40",
                )}
              >
                {slot}
              </Link>
            </li>
          ),
        )}
      </ol>

      {/* On the phone the numbers do not fit: the place in the list is text. */}
      <p className="text-body text-muted tabular-nums md:hidden">
        {`Página ${String(page)} de ${String(pageCount)}`}
      </p>

      <StepLink to={page < pageCount ? hrefFor(page + 1) : null}>
        Próxima
        <ChevronRight aria-hidden="true" className="size-4" />
      </StepLink>
    </nav>
  );
}
