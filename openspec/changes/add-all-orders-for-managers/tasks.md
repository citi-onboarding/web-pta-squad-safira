## 1. SDD

- [x] 1.1 Review the FRONT-06 baseline, the BACK-10 contract, and the teammate's navigation notes.
- [x] 1.2 Validate the role, order, and customer deltas in strict mode.
- [x] 1.3 Specify the finance submission error message and the mobile target size for reloading seller options.
- [x] 1.4 Reconcile the overlapping requirements and specify the keyboard focus and missing-seller behavior.
- [x] 1.5 Specify the unavailable-product warning for the read-only order detail.

## 2. Red

- [x] 2.1 Write and run automated cases for the role menu, finance route protection and read-only detail, manager draft exit, and portfolio salesperson filters.
- [x] 2.2 Add browser tests for portfolio filtering, role access, and accessibility at desktop and phone widths.
- [x] 2.3 Reproduce the finance resend instruction and the 28 px seller-options retry target in focused tests.
- [x] 2.4 Reproduce the missing-seller label and the keyboard focus loss in Vitest and Playwright.
- [x] 2.5 Reproduce the late editor redirect during the coverage run.
- [x] 2.6 Reproduce removal instructions for single and multiple unavailable products in the read-only warning.

## 3. Green

- [x] 3.1 Extend the role table, read-only order detail, and customer order links.
- [x] 3.2 Wire the seller options, filter and field into the existing list.
- [x] 3.3 Return the manager to the order list after a saved draft and rerun the focused tests.
- [x] 3.4 Show the ERP failure explanation to finance and enlarge the seller-options retry target to 44 px. Rerun the focused tests.
- [x] 3.5 Keep and label an unavailable seller filter and transfer focus to the seller selector before retrying.
- [x] 3.6 Guard the editor navigation when it unmounts and await the completed submission in the regression test.
- [x] 3.7 Show the unavailable-product warning without removal instructions in read-only mode and verify the writer flow.

## 4. Refactor

- [x] 4.1 Review route boundaries, query keys and responsive states, then rerun the affected tests.
- [x] 4.2 Verify that returning from the order page restores page 2 and the seller filter.
- [x] 4.3 Align the customer order permissions comment and record why the editor uses a layout effect.

## 5. Consolidation

- [x] 5.1 Record the local gates and strict OpenSpec validation from before the review cleanup. Those runs passed 724 Vitest tests and 102 Playwright tests. See the [change record](../../../docs/changes/add-all-orders-for-managers.md) for the run history.
- [x] 5.2 Review the diff against the task and write the change summary.
- [ ] 5.3 Verify the three role flows in the integrated environment after FRONT-06 and BACK-10 reach `develop`.
- [x] 5.4 Verify finance permissions, client profile links, seller filtering, and manager draft exit by applying the deltas with heading adjustments in a temporary copy.
- [x] 5.5 Verify consolidation from the updated FRONT-06 branch specs at `53a9f1b` through FRONT-17. All four changes applied in order in a temporary copy with the existing FRONT-17 delta.
- [ ] 5.6 Confirm a clean full suite after resolving the failures reproduced on the FRONT-06 base in customer pagination and the editor's 50-item limit.

## 6. Verification evidence

The runs below were recorded on 2026-12-04. Counts for the initial feature runs in tasks 2.1 through 2.2 and 3.1 through 3.3 were not captured in this record.

| Regression                                                       | Red                                                                                           | Green                                                                                                |
| ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Finance ERP error copy and writer retry (2.3, 3.4)               | Vitest reproduced the misleading resend instruction. 1 failed.                                | Vitest verified the finance copy and writer retry. 2 passed.                                         |
| Mobile seller-options retry (2.3, 3.4)                           | Chromium measured 28 px against a 40 px minimum. 1 failed.                                    | Chromium verified the larger touch target. 1 passed.                                                 |
| Keyboard focus during seller-options retry (2.4, 3.5)            | Chromium found that the seller selector did not receive focus. 1 failed.                      | Chromium confirmed that focus moved to the seller selector and stayed there during reload. 1 passed. |
| Seller code missing from the options (2.4, 3.5)                  | Vitest found that the active seller code lacked the missing-option label. 1 failed, 2 passed. | Vitest verified the label, active filter and role behavior. 3 passed.                                |
| Navigation after leaving the editor during submission (2.5, 3.6) | Vitest coverage reproduced the late redirect. 1 failed, 723 passed.                           | Focused Vitest verified both leaving the editor and staying through submission. 2 passed.            |

On 2026-12-05, the unavailable-product warning Red run failed both tests. The read-only banner displayed the removal instruction for one product and for multiple products. The Green run passed both cases and four existing editor tests that cover removal of unavailable products. After Refactor, 9 focused tests and the 19 Playwright order scenarios passed. The change record lists the failures that remain in untouched tests.

After Refactor and before the review cleanup, all 3 focused seller-filter tests, 724 Vitest tests and 102 Chromium tests passed. See the [change record](../../../docs/changes/add-all-orders-for-managers.md) for the full-suite commands and the baseline comparison.

## 7. PM review (2026-12-05)

- [x] 7.1 Merge `feat/orderDetail` (#23, with the #21 fix and the #23 back-link guard). Conflicts in `submission-banner.tsx` (the read-only `canSubmit` of this change and the `locked` refusal of #21 now share `unavailableProductsMessage(count, canSubmit && !locked)`; the unused `PRODUCT(S)_UNAVAILABLE_LOCKED` constants were dropped) and in `order-pages.test.tsx` (both `it.each` kept).
- [x] 7.2 The MODIFIED "Order page" and "Send error and retry" now carry the #23 scenario "Back from an address outside the order list" and the #21 scenario "Refusal after an inconclusive reconciliation", so archiving this change keeps them. Consolidation checked again in a temporary copy: `add-new-order-screen`, `add-order-submission-states`, `add-order-list-and-detail`, and `add-all-orders-for-managers` archived in order, both scenarios present in `openspec/specs/orders/spec.md`, `openspec validate --all --strict` 7/7.
- [x] 7.3 Origin of the `GET /pedidos/vendedores` schema and of `SELLER_CODE_MAX_LENGTH` (BACK-10, `eee775b` and `1212bb0` in develop of the back end).
