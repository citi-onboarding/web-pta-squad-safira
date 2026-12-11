# Change Documentation

This directory holds the living documentation for each shipped feature or
change in this project.

Each file describes the current state of a change — not a changelog of what
happened over time, but a snapshot of what exists and how it works, kept up
to date as the change evolves.

## How to create a new change doc

1. Copy `docs/templates/change.md` into this directory.
2. Rename it to match the OpenSpec `change-id` for this change (same
   identifier used in `openspec/changes/`).
3. Fill in the front matter and all required sections (`Objective`,
   `Change made`, `Resulting behavior`, `Impact`, `Validations executed`,
   `Related artifacts`). `Usage` and `Implementation notes` are optional.
4. The doc is created or updated within the same branch/PR as the change
   itself, finalized during Consolidation — after tests pass and
   `openspec validate --strict` succeeds — not written after the fact in a
   separate PR.
5. If this change also produced an architectural decision that meets the ADR
   trigger criteria (see `docs/adr/README.md`), open a corresponding
   `docs/adr/NNNN-*.md` and reference it via `related_adrs` in this doc's
   front matter. Most changes won't need one — that's expected, not a gap.
6. Open a Pull Request for team review.
7. After merge, update the table below.

## Index

| Change ID                      | Title                                                                          | Status      | Related ADRs |
| ------------------------------ | ------------------------------------------------------------------------------ | ----------- | ------------ |
| add-contract-proposal-screen   | Contract proposal review from the triage (IA-04)                               | in-progress | ADR-003      |
| handle-contract-notices        | Contract and order notices on the portal (E03)                                 | in-progress | ADR-003      |
| add-vacation-substitute-screen | Vacation substitute screen, notice, and label (S3T18)                          | in-progress | —            |
| adjust-triage-screen           | Triage screen adjustments (FRONT-08)                                           | in-progress | —            |
| block-expired-contract-orders  | Expired contract warning and blocked sending (S3T15)                           | in-progress | —            |
| add-triage-screen              | Document triage screen (FRONT-08)                                              | in-progress | ADR-003      |
| add-contracts-screen           | Contracts list and review form (FRONT-09)                                      | in-progress | ADR-003      |
| add-sales-dashboard-screen     | Sales dashboard screen (FRONT-07)                                              | in-progress | —            |
| add-user-management-screen     | User management screen (FRONT-12)                                              | in-progress | —            |
| add-erp-sync-log-screen        | ERP synchronization log and finance initial page (FRONT-11)                    | in-progress | —            |
| adjust-order-screen            | New order screen adjustments (FRONT-04)                                        | in-progress | ADR-002      |
| add-all-orders-for-managers    | Orders for sales managers and finance (FRONT-17)                               | in-progress | —            |
| add-order-list-and-detail      | Order list, order page, and the client's orders (FRONT-06)                     | in-progress | —            |
| add-order-submission-states    | Order submission states and credit blocks (FRONT-05)                           | in-progress | —            |
| add-new-order-screen           | New order screen (FRONT-04)                                                    | in-progress | —            |
| update-design-tokens           | Visual proposal, charts and manager app in DESIGN.md, and the Home Screen icon | in-progress | —            |
| add-customer-list-and-profile  | Client list and client profile (FRONT-03)                                      | shipped     | —            |
| add-design-system              | Design system, DESIGN.md and sign-in screen redone (FRONT-02)                  | shipped     | ADR-001      |
| add-sign-in-and-role-menu      | Sign-in screen, role menu, and protected routes (FRONT-01)                     | shipped     | —            |

<!--
Add one row per change doc.
Possible status values: in-progress · shipped · deprecated
Leave "Related ADRs" as — when the change didn't meet the ADR trigger criteria.
-->
