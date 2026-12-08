## Context

See proposal.md - Why. The API is in `develop` of the backend (BACK-09, S3T02, S3T01); `codigoVendedor` in the overdue items comes with backend PR #60. The manager app (MOB-01) already shows the same week with the same texts.

## Goals / Non-Goals

**Goals:** the weekly report on screen, the overdue list with receivables, the contract notices, finance access.

**Non-Goals:** E03, E05, E07; any number computed in the browser beyond the gauge position.

## Decisions

- **New feature `dashboard`** with its own schemas for the four answers (`WeeklySummary`, `OverdueClientList`, `ContractList`, the `titulosVencidos` of `CustomerProfile`), copied from the backend `openapi.json`. A feature never imports another, so the client profile is read with a schema of only what the screen needs. Rejected: importing `customers` (breaks `docs/architecture.md`).
- **Address keeps `data`, `aba`, `vendedor` and `pagina`**, so every view has a link; the week uses the Monday. Rejected: tabs in component state only (a reload loses them).
- **Current week by the server's clock** (`ApiClient.serverNow`), Recife day; "›" is disabled when the answered week ends today or later. Rejected: the browser clock (can be wrong) and an extra request without `data`.
- **Refresh every 60 s and on window focus** for the dashboard queries only, to meet PRD F13 criterion 4 ("reflect the changes automatically"). The app keeps `refetchOnWindowFocus: false` elsewhere. Rejected: no refresh (does not meet the criterion) and a shorter interval (more load for minutes-old data). Decision to confirm with the squad manager.
- **Paging in the browser**: the overdue route is not paged, so the list is cut in pages of 25 with `paginate`.
- **Expandable rows in `DataTable`** with an optional detail per row, shown under the row on desktop and inside the card on the phone, so the 390 px cards stay the shared ones.
- **Gauge math ported from the mobile app** (`sales-gauge.ts`) with the same tests, drawn as SVG with the `DESIGN.md` colors.

## Risks / Trade-offs

- [PR #60 not merged] → the real API answers items without `codigoVendedor` and the overdue tab shows its error; tests use the PR #60 shape. Merge #60 first.
- [Polling while the tab is in the background] → TanStack Query pauses the interval in background tabs by default.

## Migration Plan

Merge backend PR #60, then this one. Rollback restores the placeholder.
