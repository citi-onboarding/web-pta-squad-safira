import { Fragment } from "react";
import type { ReactNode } from "react";

import { cn } from "@/shared/lib/cn";

import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "./table";

export type DataTableColumn<Row> = {
  key: string;
  header: string;
  // Money and other numbers go to the right.
  align?: "start" | "end";
  cell: (row: Row) => ReactNode;
  // Draws a line above this label and value in the phone card.
  mobileDividerBefore?: boolean;
};

type DataTableProps<Row> = {
  caption: string;
  columns: readonly DataTableColumn<Row>[];
  rows: readonly Row[];
  // The row's position on the page helps when the data has no unique id.
  getRowKey: (row: Row, index: number) => string;
  mobileAction?: { key: string; beside: string };
  // Extra classes for each row and phone card, such as `relative` for a link
  // whose clickable area covers the whole row.
  rowClassName?: string;
  // Shown under the row in the table and inside its card on the phone.
  rowDetail?: (row: Row) => ReactNode;
};

// A table on larger screens; stacked cards with the same information on the
// phone, so nothing needs horizontal scrolling.
export function DataTable<Row>({
  caption,
  columns,
  rows,
  getRowKey,
  mobileAction,
  rowClassName,
  rowDetail,
}: DataTableProps<Row>) {
  const action = columns.find((column) => column.key === mobileAction?.key);
  const mobileColumns = columns
    .filter((column) => column !== action)
    .map((column) => ({
      column,
      inlineAction: column.key === mobileAction?.beside ? action : undefined,
    }));

  return (
    <>
      <div className="hidden md:block">
        <Table>
          <TableCaption>{caption}</TableCaption>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              {columns.map((column) => (
                <TableHead
                  key={column.key}
                  className={cn(column.align === "end" && "text-right")}
                >
                  {column.header}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row, index) => {
              const detail = rowDetail?.(row);
              return (
                <Fragment key={getRowKey(row, index)}>
                  <TableRow className={rowClassName}>
                    {columns.map((column) => (
                      <TableCell
                        key={column.key}
                        data-align={column.align ?? "start"}
                        className={cn(
                          column.align === "end" && "text-right tabular-nums",
                        )}
                      >
                        {column.cell(row)}
                      </TableCell>
                    ))}
                  </TableRow>
                  {detail ? (
                    <TableRow className="hover:bg-transparent">
                      <TableCell colSpan={columns.length}>{detail}</TableCell>
                    </TableRow>
                  ) : null}
                </Fragment>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <ul aria-label={caption} className="flex flex-col gap-2 md:hidden">
        {rows.map((row, index) => (
          <li
            key={getRowKey(row, index)}
            className={cn(
              "rounded-tile border bg-surface px-4",
              action ? "py-2" : "py-3",
              rowClassName,
            )}
          >
            <dl
              className={cn(
                "grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-4",
                action ? "gap-y-0.5" : "gap-y-1",
              )}
            >
              {mobileColumns.map(({ column, inlineAction }) => (
                <div
                  key={column.key}
                  data-divider={column.mobileDividerBefore === true}
                  className={cn(
                    "col-span-2 grid grid-cols-subgrid items-baseline",
                    column.mobileDividerBefore && "mt-1 border-t pt-1.5",
                  )}
                >
                  <dt
                    className={cn(
                      "text-caption font-semibold text-muted",
                      inlineAction && "self-center",
                    )}
                  >
                    {column.header}
                  </dt>
                  <dd
                    className={cn(
                      "text-body break-words",
                      column.align === "end" && "text-right tabular-nums",
                      inlineAction && "flex items-center justify-end gap-2",
                    )}
                  >
                    {column.cell(row)}
                    {inlineAction?.cell(row)}
                  </dd>
                </div>
              ))}
            </dl>
            {rowDetail?.(row) ?? null}
          </li>
        ))}
      </ul>
    </>
  );
}
