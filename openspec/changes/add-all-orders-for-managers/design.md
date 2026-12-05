## Context

FRONT-06 supplies the order list and detail. Its list PR #22 is already contained in the detail branch of PR #23, which is the local base while both reviews remain open. The BACK-10 contract and implementation are in backend PRs #41 and #42.

The active FRONT-04, FRONT-05 and FRONT-06 changes describe the behavior before this role expansion. Apply their deltas in that order before applying FRONT-17. FRONT-17 updates the affected list, filter, detail, submission and draft requirements by name. It replaces the old access and customer-order requirements because their scenario names described the former permissions. The submission delta keeps the original `Send hands over` scenario name. FRONT-06 uses `Items in the order detail` to identify the read-only item table separately from the order editor.

## Goals / Non-Goals

- Reuse the existing list, detail, table, cards and native select.
- Preserve the existing client and status filters and the direct-detail back link.
- Finance approval and rejection remain out of scope.

## Decisions

- Keep the role home entries first. Apply finance create and edit denials before menu prefix matching. Separate read permission from creation and submission permissions.
- Read salesperson options from BACK-10 with Zod. Use the code when the name is unavailable, as the order detail already does. Keep the existing list usable while the seller options are loading or unavailable. On retry, focus the native seller selector before starting the request so keyboard focus remains visible.
- Keep the seller code in the address and query key for the two all-portfolio roles. Separate assigned and all-portfolio list caches so a change in scope cannot reuse the other scope's list data. Ignore a manually supplied seller code for VENDEDOR because BACK-10 returns 403 when that role sends it. Reset pagination when the selection changes. After a successful options response, label a selected code missing from that response without clearing it. Preserving the code keeps shared links scoped to their original filter.
- Preserve the existing navigation state and the customer profile fallback. Finance sees order information and status, and mutation controls remain available to the existing writer roles.

## Risks / Trade-offs

Live homologation depends on the frontend and backend changes reaching the integrated environment. Automated checks use the BACK-10 response shapes and a simulated API. The access changes extend the current permission table and introduce no new architectural boundary.
