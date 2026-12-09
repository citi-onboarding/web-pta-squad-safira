---
change_id: add-triage-screen
date: 2026-12-09
status: in-progress
owners: [Luana Allatta Guerra]
tags: [triage, documents, order-draft, agent]
related_adrs: [ADR-003]
openspec_change: openspec/changes/add-triage-screen/
---

# Document triage screen (FRONT-08)

## Objective

Let the salesperson and the sales manager send a document a client mailed, see what the agent concluded and why, and review the order it read before building the order (S3T11; US-018, US-019, US-023). Nothing is confirmed without a person's review (RN-10, RN-19).

## Change made

- **New feature `src/features/triage`.**
  - Strict Zod schemas copied from `openapi.json` of the backend, develop **9209252** (IA-02 #58 and #61, IA-03 contract #66).
  - The triage routes, the order draft from the document, and the queries `["triage", id]` and `["triage-file", id]`.
  - The review rules in `lib/order-review.ts` and the components.
- **Routes.** `src/app/routes/triage-page.tsx` replaces the placeholder at `/triagem`. `src/app/routes/triage-result-page.tsx` opens `/triagem/:id`. `role-access.ts` opens `/triagem/:id` to VENDEDOR and GERENTE.
- **API client** (`src/shared/lib/api/create-client.ts`).
  - Sends a `FormData` body as it is, without JSON or `Content-Type`.
  - Gains `download`, which returns a `Blob` with the session. Its timeout covers the answer, not the reading of the file.
- **Shared product catalog.** The catalog and the product search move from `features/orders` to `src/shared/lib/product-catalog.ts` and `src/shared/lib/product-search.ts` (ADR-003, extended). The order screen behaves the same.
- **Item chips.** `StatusChip` gains the four item review statuses, recorded in `DESIGN.md`.
- **Order screen notice.** `src/app/routes/edit-order-page.tsx` shows the notice the triage opens it with, once.
- **Test API.** The default MSW handlers answer every `/triagem` route.

## Resulting behavior

- **Upload** (`/triagem`).
  - The page shows the prototype text and a drop area with "Escolher arquivo" and the limits of ADR 0004.
  - It refuses a file that is not a PDF or that is above 5 MB before sending.
  - From a client profile, `?cliente=<id>` goes with the file; an invalid id counts as no client.
  - While the agent works, the page announces "O agente está lendo o documento e consultando o portal…" (up to 90 s), then opens the result.
  - Errors: `IA_INDISPONIVEL`, `CLIENTE_NAO_ENCONTRADO` (with "Enviar sem cliente"), or the general message.
- **Result** (`/triagem/:id`).
  - The PDF sits beside the result, from a `blob:` copy that is released on leaving, with "Abrir o PDF". At 390 px the document comes above the result.
  - The result shows the classification and its reason, the agent's steps with the prototype note, the client section, the observations, and the alerts.
  - The unread document shows its actions, and every loading, error, and not-found state has its text.
- **Client.**
  - It can come identified by CNPJ (with the available credit), indicated at upload, or chosen among the candidates or through "Buscar outro cliente…".
  - "Trocar cliente" and "Cancelar" change or keep the choice.
  - A conflict reads the triage again.
- **Order.**
  - "Itens lidos · {n} itens · {m} para revisar", with a chip per item.
  - An unmatched item takes a product and a quantity, or is removed with "Desfazer".
  - A unit mismatch asks for the quantity, never prefilled, with the roll conversion text.
  - A merged item asks for "Confirmo a soma".
  - "Confirmar e montar o pedido" stays disabled with its reason until the client is chosen, active, and in the portfolio, and every item is resolved. It also stays disabled when one product adds up to more than 9999 or there are more than 50 products.
  - Confirming opens the draft with `documentoId`, copies the items, and opens the order screen with "Itens conferidos. Revise o pedido e envie.". If the items fail after the draft opened, it opens the order screen with "Não foi possível copiar os itens. Inclua-os no pedido.".
- **Contract and other documents.**
  - A contract reads "Proposta do agente: cadastrar o contrato". The salesperson also reads that the manager registers contracts. The manager sees no button until IA-04.
  - Another document reads "Este documento não é pedido nem contrato.".
- **Discard and finished states.**
  - "Descartar" asks on the screen first.
  - A discarded or confirmed triage shows for reading only.

## Impact

- **Backend.**
  - Reads the IA-02 routes and the IA-03 contract; no backend change.
  - Until IA-03's implementation is on develop, the real server returns `pedido: null` for an order. The page then reads "O agente não leu os itens deste documento. Monte o pedido manualmente.".
- **Order screen.** It reads a notice from history state and clears it after showing it.
- **Merge order.** `role-access.ts`, `router.tsx`, and `handlers.ts` are also changed by PR #33 (churn risk). The second to merge keeps both changes.
- **Pending answers from the PM.** Five questions are in the design ("Questions to the PM"): the 5 MB refusal before sending, the finished states, the upload errors, the observations without a task text, and the `ARQUIVO_NAO_GUARDADO` text.

## Validations executed

09/12/2026, Node 22.23.5:

- **Red (a4a28b3).**
  - The 3 new API client tests failed, because `FormData` was sent as JSON and `download` did not exist.
  - The triage unit files did not load, because the modules did not exist.
  - 60 of 61 page tests failed. The one that passed checks the order screen without a notice.
- **Green (3dad55c).**
  - Triage unit tests: 62 passed. Page tests: 61 passed. Status chip tests: 42 passed; the four item chips were tested first and failed.
  - Typecheck and lint are clean.
  - Full suite: 1208 of 1210, with the known `customer-pages.test.tsx` timing tests failing.
  - In jsdom a `File` sent through MSW loses its name, so those tests check its type. The unit test with a fake client checks the `File` itself.
- **Refactor and e2e (3a8cded).** The inactive product label got a page test. `e2e/triage.spec.ts`: 10 passed.
- **Self-review fixes (521dcce).** The test of the stale refusal failed when the fix was removed.
- **`/code-review` fixes.** Red at dac4587, Green at 67f5ecf: 172 tests passed. One finding was kept as a PM question.
- **`/citi-code-review`.** It approved the change and asked for two improvements: ADR-003 now lists the product catalog, and this document was written.
- **`pnpm format:check`:** passed.
- **`pnpm verify`.** Typecheck and lint passed. Tests: 1218 of 1219. The one failure is a `customer-pages.test.tsx` timing test; this branch does not change that file or the client search, and the file passed 46 of 46 twice when run alone. `pnpm spec:validate` (16 of 16) and `pnpm skills:check` were run on their own and passed.
- **`pnpm test:coverage`:** 1215 of 1219. The 4 failures are the same `customer-pages.test.tsx` timing tests, so no coverage table was printed.
- **`pnpm build`:** passed.
- **`pnpm test:e2e`:** 145 passed, including the 10 tests of `e2e/triage.spec.ts`.
- **`openspec validate add-triage-screen --strict`:** valid.

## Related artifacts

- Proposal: `openspec/changes/add-triage-screen/proposal.md`
- Specifications: `openspec/changes/add-triage-screen/specs/triage/spec.md` and `openspec/changes/add-triage-screen/specs/customers/spec.md`
- Design: `openspec/changes/add-triage-screen/design.md`
- Tasks: `openspec/changes/add-triage-screen/tasks.md`
- ADR: [ADR-003](../adr/ADR-003-api-data-shared-by-features.md), extended with the product catalog. No new ADR: the API client change is additive and reversible.

## Usage

- A salesperson or the manager opens "Subir documento na triagem" on a client profile, or `/triagem`, and sends a PDF.
- A result can be reopened at `/triagem/<id>`.
- To open the contract form from the triage (IA-04), add the "Conferir o cadastro" action in `src/features/triage/components/triage-result.tsx`, where the contract proposal is shown for a GERENTE.

## Implementation notes

- **Out of scope.**
  - The PDF and ERP prices side by side (E08).
  - The summary and forwarding of OUTRO (E06).
  - The contract form (IA-04).
  - Editing quantities of checked items, which is done on the order screen.
- **Steps and alerts.** They show the server's Portuguese `detalhe`. The observations show the model's text as plain text.
- **Not done.** No manual check against the real backend: IA-03's implementation is not on develop yet.
