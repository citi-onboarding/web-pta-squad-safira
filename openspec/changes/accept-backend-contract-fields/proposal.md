## Why

Backend `develop` now fills two fields that the portal's strict response schemas reject. `GET /contratos` returns the new `avisoTratadoPorNome` (E03, backend #76), and a `CONTRATO` triage returns the `contrato` proposal instead of `null` (IA-04, backend #75). With the current schemas, the contract list, the dashboard notices, and every contract triage result fail with a contract error as soon as that backend is deployed. The E03 and IA-04 screens are still in progress, so the portal must accept the fields before the release.

## What Changes

- The contract list item accepts `avisoTratadoPorNome` (string or null). The screens do not show it yet; the E03 screen (web #47) will.
- The triage result accepts `contrato` as the backend's contract proposal object or null. The triage screen keeps showing what it shows today; the IA-04 review screen will use the proposal.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `contracts`: the contract list keeps loading when the server reports who handled a notice.
- `triage`: a contract triage result keeps loading when the server sends its contract proposal.

## Impact

- `src/shared/lib/contract-list.ts` and `src/features/triage/types/triage.ts`, with tests.
- No visible change. Required before backend `develop` (with #75 and #76) reaches `main`.
