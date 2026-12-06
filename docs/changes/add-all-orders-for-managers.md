---
change_id: add-all-orders-for-managers
date: 2026-12-04
status: in-progress
owners: [Luana Allatta Guerra]
tags: [front-end, orders, permissions]
related_adrs: []
openspec_change: openspec/changes/add-all-orders-for-managers/
---

# Orders for sales managers and finance (FRONT-17)

## Objective

Let sales managers and finance track orders across seller portfolios under US-010 and RN-08.

## Change made

The route reuses the FRONT-06 order list, seller column and responsive cards. It validates the seller options returned by `GET /pedidos/vendedores` and sends the selected `codigoVendedor` as `vendedor` to `GET /pedidos`. The list address carries the filters and page, and the cache separates assigned portfolios from all portfolios.

Finance write routes are denied before the menu grants access to order pages. Read-only order details keep the order status and history. Customer profiles give finance access to the same detail.

## Resulting behavior

- GERENTE and FINANCEIRO see **Pedidos** and can combine seller, client and status filters. The portfolio seller appears between **Cliente** and **Data** and on 390 px cards. The seller code is shown when the name is unavailable.
- A selected code missing from a successful seller options response remains active and is labeled **(não consta nas opções)** until the user changes or clears it.
- VENDEDOR sees **Meus pedidos** for their own portfolio. A seller parameter in a pasted address is ignored and the seller options endpoint is never called for that role.
- FINANCEIRO can read orders from the list and the customer profile. Creation and edit routes show access denied, and the detail hides edit and resend actions. The submission error explains that the ERP did not confirm the order.
- In read-only mode, an unavailable-product warning lists the affected products and their ERP codes without removal or resend instructions.
- **Voltar** restores the originating list filters and page. An order opened directly returns to the customer profile.
- **Salvar rascunho e sair** returns GERENTE and VENDEDOR to their orders list. A send that completes after they leave the editor updates the order and keeps them on the current page.

## Impact

The backend remains responsible for deciding which orders each role can access. The portal uses the existing BACK-10 contract and queries seller options only for the two roles that can filter by portfolio. If that options request fails, the list stays usable and the filter offers a retry with a 44 px touch target. Activating the retry moves focus to the seller selector before loading starts.

## Validations executed

The focused regressions reproduced the misleading finance alert, the undersized retry target, focus loss, and the missing seller label. The coverage run also reproduced a late redirect after leaving the order editor. The task checklist records the Red and Green run counts.

The full Vitest, coverage and Playwright counts below reflect the runs before the review cleanup that restored inherited search tests. A focused repeat after the cleanup passed the finance profile link case and failed two inherited cases. The same cases failed in a temporary checkout of FRONT-06 commit `e133078`.

| Command or check                                                                             | Result                                                                                                                                                                                                             |
| -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `pnpm format:check`                                                                          | All matched files use Prettier code style.                                                                                                                                                                         |
| `pnpm verify` with `VITEST_MAX_WORKERS=3`                                                    | 724 tests passed in 72 files. TypeScript, ESLint, all 10 strict OpenSpec checks, and the agent skills check passed.                                                                                                |
| `pnpm exec openspec validate add-all-orders-for-managers --strict`                           | Change is valid.                                                                                                                                                                                                   |
| OpenSpec consolidation in a temporary copy                                                   | Applied FRONT-04, FRONT-05, FRONT-06, and FRONT-17 in order using the upstream heading fixes on `feat/orderDetail` at `53a9f1b`. Verified finance access, profile links, seller filtering, and manager draft exit. |
| Chromium with a delayed `/auth/me` response                                                  | For GERENTE and FINANCEIRO, verified that the loader makes zero order requests before the session resolves. The **Pedidos** page then requested `/pedidos?vendedor=V02` and `/pedidos/vendedores`.                 |
| `pnpm build`                                                                                 | The Vite production build completed. Vite emitted the existing advisory for a minified chunk over 500 kB.                                                                                                          |
| `pnpm test:coverage --pool=threads --maxWorkers=3 --reporter=dot --coverage.reportOnFailure` | 724 tests passed in 72 files with 98.49% line and 94.93% branch coverage. The configured thresholds passed.                                                                                                        |
| `pnpm test:e2e`                                                                              | 102 Chromium tests passed. The suite checks the role flows with axe on desktop and at 390 px in both themes, including keyboard focus during seller option recovery.                                               |

The baseline comparison used `pnpm exec vitest run src/app/routes/customer-pages.test.tsx src/features/orders/__tests__/order-editor.test.tsx -t 'keeps the field and the list together|refuses a 51st line' --pool=threads --maxWorkers=1` on 2026-12-04. Both revisions failed the customer list browser-back pagination case and the editor's 51st-line case.

### Review follow-up on 2026-12-05

The nine focused tests passed. They cover the read-only product warning in singular and plural, the editor's removal flow, navigation after submission, and the finance link on the customer profile. The full OpenSpec chain applied in a temporary copy using FRONT-06 commit `53a9f1b`.

| Command                                                                                      | Result                                                                                                                                                                                               |
| -------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm format:check`                                                                          | Passed.                                                                                                                                                                                              |
| `pnpm verify` with `VITEST_MAX_WORKERS=2`                                                    | TypeScript and ESLint passed. Vitest reported 724 passed and 2 failed. The customer typo-search and editor 51st-line cases failed.                                                                   |
| `pnpm spec:validate` and `pnpm skills:check`                                                 | All 10 strict OpenSpec checks and the agent skills check passed when run separately.                                                                                                                 |
| `pnpm build`                                                                                 | The Vite production build passed.                                                                                                                                                                    |
| `pnpm test:coverage --pool=threads --maxWorkers=2 --reporter=dot --coverage.reportOnFailure` | 723 passed and 3 failed, with 98.50% line coverage and 94.85% branch coverage. The unchanged cases for typing before pagination, zero quantity in product search, and the editor's 51st line failed. |
| `pnpm test:e2e e2e/orders.spec.ts`                                                           | All 19 Chromium order scenarios passed.                                                                                                                                                              |

## Related artifacts

- [OpenSpec proposal](../../openspec/changes/add-all-orders-for-managers/proposal.md)
- [Design](../../openspec/changes/add-all-orders-for-managers/design.md)
- [Role access specification](../../openspec/changes/add-all-orders-for-managers/specs/auth/spec.md)
- [Orders specification](../../openspec/changes/add-all-orders-for-managers/specs/orders/spec.md)
- [Customer profile specification](../../openspec/changes/add-all-orders-for-managers/specs/customers/spec.md)
- [Task checklist](../../openspec/changes/add-all-orders-for-managers/tasks.md)
- ADR assessment is not applicable. The change uses the existing role guard and BACK-10 contract. The review fixes adjust the order alert, the retry control, and test timing within the existing frontend boundaries.

## Usage

Sign in as a sales manager or finance user, open **Pedidos**, and choose a seller. Open an order and use **Voltar** to return to the same filters. Sign in as a salesperson to verify the assigned portfolio in **Meus pedidos**.

## Implementation notes

The affected route tests synchronize input changes and wait for the mocked HTTP and router updates. The editor marks itself as left in the layout-effect cleanup so the completed submission can update the cache without redirecting the user. The regression test waits for that cache update after navigating away. The browser tests exercise typing, focus, and navigation.

The FRONT-17 delta replaces the former access and profile rules and updates the other affected requirements by name. The FRONT-05 and FRONT-06 docs stay as provided by the base branch. The FRONT-06 owner resolved both upstream heading conflicts and confirmed the read-only links for finance in the customer profile. The consolidated result uses the existing FRONT-17 delta.

PR #25 targets FRONT-06 `feat/orderDetail`, which includes the list from PR #22. The consolidation check used base commit `53a9f1b`. Align FRONT-17 with `develop` after FRONT-06 lands. The browser tests simulate the backend contract. The integrated acceptance check for the three roles remains pending until FRONT-06 (frontend PRs #22 and #23) and BACK-10 (backend PRs #41 and #42) are available there.
