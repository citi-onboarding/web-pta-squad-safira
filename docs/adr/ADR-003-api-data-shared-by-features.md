---
title: ADR-003
status: proposed
date: 2026-12-09
owners: [Luana]
tags: [front-end, architecture, api]
supersedes: null
superseded_by: null
---

# ADR-003: API data that more than one feature reads lives in `src/shared/lib`

## Context

`AGENTS.md` asks for two things that pull apart here:

- every external API response is validated with Zod at the feature's endpoint boundary;
- a feature never imports another feature, and genuinely shared code is promoted to `src/shared`.

FRONT-09 (`add-contracts-screen`) adds a contract review form that has to search the client portfolio exactly like the client list does, by company name, ERP code, or CNPJ. That portfolio comes from loading every page of `GET /clientes`, with the consistency checks and the size limit of ADR-002, and the search over it is tuned with Fuse. Both belonged to `features/customers`.

The `contracts` feature cannot import them from there. Copying them would mean two loads of the same portfolio under two cache keys, and two searches that drift apart over time.

## Decision

When more than one feature reads the same API data, its request, its Zod schema, and its TanStack Query options move together to one module in `src/shared/lib`, named after the data rather than after a screen. That module is still that data's endpoint boundary: it validates every response, and no feature reads that endpoint any other way.

FRONT-09 applies this to the client portfolio and its search, and to the contracts list:

- `src/shared/lib/client-portfolio.ts`: `GET /clientes`, every page, under the query key `["customers", "portfolio"]`;
- `src/shared/lib/client-search.ts`: the search, generic over `{ razaoSocial, codigoErp, cnpj }`;
- `src/shared/lib/contract-list.ts`: `GET /contratos`, under the query key `["contracts", "list"]`, read by the contracts page and the dashboard's notices (each screen keeps its own `select` and refresh).

FRONT-08 (`add-triage-screen`) applies it to the product catalog, read by the order screen and the triage review:

- `src/shared/lib/product-catalog.ts`: `GET /produtos`, every page, under the query key `["orders", "products"]`;
- `src/shared/lib/product-search.ts`: the search, generic over `{ codigoErp, descricao }`.

The triage reads only the order id from `POST /pedidos` and `PUT /pedidos/:id/itens`, so it keeps its own minimal schema for them (the third rule below).

These rules must hold:

- shared API modules never import from `src/features` or `src/app`;
- an endpoint that only one feature reads stays in that feature;
- a feature that also needs other fields of the same endpoint keeps its own schema for them, as `features/customers` does for the client profile.

## Consequences

### Positive

- One load and one cache entry of the portfolio serve both the client list and the contract review form.
- The search behaves the same on both screens, and one test suite (`client-search.test.ts`) covers it.
- The boundary between features stays intact.

### Negative

- `src/shared/lib` now holds API calls, so a reader can no longer find every endpoint by looking only under `src/features/*/api`.
- The portfolio and search tests still live in `features/customers/__tests__`, beside the 122-client test data they use, because shared code cannot import that data.
- A change to `GET /clientes` now touches shared code that two features rely on.

## Alternatives considered

### Copy the portfolio load and the search into `features/contracts`

Rejected: it duplicates about 200 lines of tuned code, loads the same data twice under two keys, and lets the two searches drift apart.

### Let `src/app` load the portfolio and pass a search function to the form

Rejected: it moves the remote state out of TanStack Query's hands in the feature and puts data loading in the route layer, which `AGENTS.md` keeps for routing and composition.

### A server-side client search endpoint

Not available: ADR-002 keeps the client search in the browser until the portfolio grows past 3,000 clients.

## References

- OpenSpec change `openspec/changes/add-contracts-screen/` (design, "Client portfolio and search in `src/shared`").
- Change summary `docs/changes/add-contracts-screen.md`.
- OpenSpec change `openspec/changes/add-triage-screen/` and change summary `docs/changes/add-triage-screen.md` (the product catalog).
- [ADR-002](ADR-002-list-search-and-pages-in-the-browser.md): search and pages of lists in the browser.
