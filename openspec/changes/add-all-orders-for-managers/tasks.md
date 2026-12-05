## 1. SDD

- [x] 1.1 Review the FRONT-06 baseline, the BACK-10 contract, and the teammate's navigation notes.
- [x] 1.2 Validate the role, order, and customer deltas in strict mode.
- [x] 1.3 Specify the finance submission error message and the mobile target size for reloading seller options.
- [x] 1.4 Reconcile the overlapping requirements and specify the keyboard focus and missing-seller behavior.

## 2. Red

- [x] 2.1 Write and run automated cases for the role menu, finance route protection and read-only detail, manager draft exit, and portfolio salesperson filters.
- [x] 2.2 Add browser tests for portfolio filtering, role access, and accessibility at desktop and phone widths.
- [x] 2.3 Reproduce the finance resend instruction and the 28 px seller-options retry target in focused tests.
- [x] 2.4 Reproduce the missing-seller label and the keyboard focus loss in Vitest and Playwright.
- [x] 2.5 Reproduce the late editor redirect during the coverage run.

## 3. Green

- [x] 3.1 Extend the role table, read-only order detail, and customer order links.
- [x] 3.2 Wire the seller options, filter and field into the existing list.
- [x] 3.3 Return the manager to the order list after a saved draft and rerun the focused tests.
- [x] 3.4 Show the ERP failure explanation to finance and enlarge the seller-options retry target to 44 px. Rerun the focused tests.
- [x] 3.5 Keep and label an unavailable seller filter and transfer focus to the seller selector before retrying.
- [x] 3.6 Guard the editor navigation when it unmounts and await the completed submission in the regression test.

## 4. Refactor

- [x] 4.1 Review route boundaries, query keys and responsive states, then rerun the affected tests.
- [x] 4.2 Verify the filtered page 2 round trip and make the product search test independent of typing speed.

## 5. Consolidation

- [x] 5.1 Rerun the documented local gates and strict OpenSpec validation. The final runs passed 724 Vitest tests and 102 Playwright tests. See the [change record](../../../docs/changes/add-all-orders-for-managers.md) for commands and coverage.
- [x] 5.2 Review the diff against the task and write the change summary.
- [ ] 5.3 Verify the three role flows in the integrated environment after FRONT-06 and BACK-10 reach `develop`.
- [x] 5.4 Apply FRONT-04 through FRONT-17 to a temporary copy of the main specs. Verify finance permissions, client profile links, seller filtering, and manager draft exit in the result.
