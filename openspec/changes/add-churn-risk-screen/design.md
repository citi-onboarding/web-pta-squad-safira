## Context

See proposal.md for the motivation. The contract is `openapi.json` of `backend-pta-squad-safira` at `948f349` (PR #48, `add-churn-risk-list`); its implementation is PR #53 (`31e0af6`), not merged yet. The order list of FRONT-06/FRONT-17 already solves the same problems on a smaller scale (filters in the address, a salesperson select for the all-portfolio roles, role-dependent columns), and the active change `add-all-orders-for-managers` already modifies "Menu by role": this change's delta applies after it.

## Goals / Non-Goals

**Goals:**

- One new feature folder, `src/features/churn-risk`, named after the capability.
- Reuse `DataTable`, `SelectField`, `Modal`, `Banner`, `EmptyState`, `ErrorState`, `LoadingState`, `formatMoney`, `formatDate` and `formatDateTime`; add the shared `TextAreaField` for "Próxima ação".

**Non-Goals:**

- Paging: the contract does not page the list (about 120 clients in total, fewer at risk), so the page shows every item.
- Sorting on the client: the server owns the order (ALTO first, then probability).

## Decisions

- **Feature boundary.** The list, the contact mutation and their schemas live in `features/churn-risk`. The profile's risk card stays in `features/customers`, which reads `risco` from its own profile schema (features do not import each other). The band chip is the only shared piece, so it goes to `src/shared/components/ui/risk-chip.tsx`, with its own test. Rejected: extending `StatusChip`, whose union mixes client and order statuses with labels from `status-labels.ts`; a band is not a status.
- **Chip appearance.** DESIGN.md has no green or yellow and keeps red for errors. Alto: filled Marinho with a warning triangle; Médio: Bruma fill with a downward trend icon; Baixo: solid outline with a check. "Contato atrasado" is a deadline, not an error: Bruma fill with a clock, plus the word. A row is added to the chip table of DESIGN.md.
- **Filters outside the data.** The filters render outside the part that depends on the answer, so they stay (with the focus) while a new filter loads and after a failure. The page query uses `placeholderData: keepPreviousData` only to keep the filter options: while the placeholder is shown the list area shows the loading state, never the previous filter's clients. Failure is `isError`; a request paused by an offline browser (`fetchStatus: "paused"`) still shows the loading state.
- **Filters in the address.** `?vendedor=&segmento=`, like the order list, so reload, sharing and back keep the filter. The query key holds the scope and both filters. `vendedor` is read only for GERENTE and FINANCEIRO; for VENDEDOR it is dropped before the request (the contract answers 403). The options come from the response itself (`vendedores`, `segmentos`), which the server computes before the filters, so changing a filter never empties the select. Rejected: a separate request for the options; the contract has none.
- **"Current" contact.** `contato` is the client's most recent contact from any calculation, while `CONTATO_JA_REGISTRADO` refers to the risk row. A contact whose time is at or after the item's `calculadoEm` was recorded on this calculation (nobody can record on a calculation before it exists); an older one belongs to an earlier week. Only a current contact hides the deadline and "Marcar contato". Rejected: hiding the button whenever `contato` is not null; that would block the manager from recording this week's call for a client who was called weeks ago.
- **Contact mutation.** `POST` with `{ resultado, proximaAcao }` (question 20). On 200, pending reads of the lists are cancelled (`cancelQueries`) and the returned item replaces the row in every cached list (`setQueriesData` over the `["churn-risk","list"]` prefix), so neither another filter nor a late answer shows it without the contact. On 409 or 404 the dialog closes, an information banner explains with the texts of the S3T05 card, and the list queries are invalidated. Any other failure keeps the dialog open, with what was typed, and the error.
- **One contact flow.** `useContactRecording` (in `features/churn-risk/components`) owns the dialog state, the draft, the validation, the mutation, the banner and the focus, and is used by the page, the profile and the salesperson's block. After a recorded contact the focus goes to the contact text (marked with `data-contact-of`, the first visible copy, since the list renders a table and phone cards); after a refusal it goes to the banner. `Modal` gains `onCloseFocus` for this; without it the focus returns to the opener as before. A refusal calls `onRefused`, which the profile page uses to invalidate its own query (a feature does not import another feature's query keys).
- **Profile contact.** The profile reads the unfiltered list of its scope (the key the page and the salesperson's block already use) with a one-minute `staleTime`, and finds the client by id, so a segment changed in the ERP after the calculation does not hide it. The banner renders even when the client left the list.
- **Navigation origin.** The list sends its address under its own state key (`origin`, `src/shared/lib/navigation-origin.ts`); `fromOfState` and `isOriginAt` are used by the menu and the profile's back link, both comparing without letter case like the router.
- **Dates.** `calculadoEm` is a moment (`parseAbsolute` + `formatDateTime`, Recife); `contato.em` shows only its Recife day (`formatDay`), as the card's "Contato em {dd/mm/aaaa}". `ultimaCompraEm` and `prazoContato` are calendar dates (`formatDate`).
- **Profile schema.** `customerProfileSchema` gains `risco: { faixa, motivoPrincipal, calculadoEm } | null` as a required field, as the contract has it since `948f349` (the profile answers `null` today). Test fixtures gain `risco: null`.

## Risks / Trade-offs

- [The list route exists only after backend PR #53 is deployed] → Tests and the browser checks simulate the API with the contract's shapes; the "How to test" in the pull request uses MSW and page routing until the backend is in `develop`.
- [Two active changes modify "Menu by role"] → This delta repeats the full requirement including FRONT-17's entries; archive `add-all-orders-for-managers` first.
- [A contact time equal to or after `calculadoEm` from a clock skew] → The server still refuses a second record with `CONTATO_JA_REGISTRADO`, which the page explains.

## Migration Plan

Not applicable: a new page and an additive field. Rollback is reverting the pull request.
