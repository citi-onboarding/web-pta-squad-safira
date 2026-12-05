## Context

FRONT-06 supplies the order list and detail. FRONT-17 PR #25 targets `feat/orderDetail` (FRONT-06 PR #23), which includes the list from PR #22. Align #25 with `develop` after FRONT-06 lands. The BACK-10 contract and implementation are in backend PRs #41 and #42.

The active FRONT-04, FRONT-05 and FRONT-06 changes describe the behavior before this role expansion. Apply their deltas in that order before applying FRONT-17. The FRONT-17 delta updates the affected orders requirements and replaces the former access and customer-order requirements. FRONT-05 preserves FRONT-04's `Send hands over` scenario name, and FRONT-06 names the read-only table requirement `Order detail items`. Both corrections are in `feat/orderDetail` at `53a9f1b`. The FRONT-17 delta applies to that base as written.

## Goals / Non-Goals

- Reuse the existing list, detail, table, cards and native select.
- Preserve the existing client and status filters and the direct-detail back link.
- Finance approval and rejection remain out of scope.

## Decisions

- Keep the role home entries first. Apply finance create and edit denials before menu prefix matching. Separate read permission from creation and submission permissions.
- Read salesperson options from BACK-10 with Zod. Use the code when the name is unavailable, as the order detail already does. Keep the existing list usable while the seller options are loading or unavailable. On retry, focus the native seller selector before starting the request so keyboard focus remains visible.
- Keep the seller code in the address and query key for the two all-portfolio roles. Separate assigned and all-portfolio list caches so a change in scope cannot reuse the other scope's list data. Ignore a manually supplied seller code for VENDEDOR because BACK-10 returns 403 when that role sends it. Reset pagination when the selection changes. After a successful options response, label a selected code missing from that response without clearing it. Preserving the code keeps shared links scoped to their original filter.
- Preserve the existing navigation state and the customer profile fallback. FRONT-06 displayed order numbers as plain text for finance (`ab44db5`). The FRONT-17 customer delta links those numbers to the read-only order detail now that finance can open it. The existing writer roles retain creation, editing and submission. The FRONT-06 owner confirmed this navigation change during review.
- The protected route waits for session data before rendering its children. The role guard and the order page share the session query, so the list starts with the resolved role.
- Keep the unavailable-product list in the read-only detail and show removal instructions only when the user can submit the order.
- Mark the editor as left in the `useLayoutEffect` cleanup as it unmounts. An in-flight send can then update the cached order without navigating away from the page the user opened. Saving a draft and exiting uses a separate navigation path.

## Risks / Trade-offs

Live homologation depends on the frontend and backend changes reaching the integrated environment. Automated checks use the BACK-10 response shapes and a simulated API. The access changes extend the current permission table and introduce no new architectural boundary.
