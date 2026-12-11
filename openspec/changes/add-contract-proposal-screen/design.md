## Context

The backend change `add-contract-proposal` (IA-04) publishes `TriageResult.contrato` as `TriageContract`: number, client, start, end, `fimCalculadoPelaVigencia`, notice period, renewal, payment term in days and as printed, minimum volume, addendum, `antecedenciaAvisoDias: 30`, `dataLimiteAviso`, five excerpts, and the registry alerts. `POST /contratos` accepts `documentoId` and answers `409 DOCUMENTO_JA_CONFIRMADO` and `422 DOCUMENTO_INVALIDO`. The web's `ContractReviewForm` (S3T09) takes initial values in the API's shapes and, per field, the excerpt the value came from (handoff of S3T09). The triage feature and the contracts feature cannot import each other.

## Goals / Non-Goals

**Goals:**

- The manager checks the proposal beside the PDF and registers it with the triage's document.
- The alerts and notes the backend computes are shown as they come.

**Non-Goals:**

- Recomputing dates or the deadline in the browser: the form already previews the deadline from the values (RN-11).
- Editing a saved contract (E06).

## Decisions

1. **The form opens inside the triage result, composed in `src/app`.** `TriageResult` receives a render prop for the contract review; the triage page renders `ContractReviewForm` there. The PDF stays beside the form, as it does for an order. Rejected: a new route `/triagem/:id/contrato`, which would lose the PDF beside the form or duplicate the preview; importing the form from the triage feature, which breaks the feature boundary.
2. **The triage maps its proposal to the form's values.** A function in the triage feature turns `contrato`, `arquivo`, and the triage `id` (the document) into plain values in the API's shapes, and the excerpts by form field: `fim` → end, `avisoPrevio` → notice period, `renovacao` → renewal, `prazoPagamento` → payment term, `volumeMinimo` → minimum volume. A null excerpt is left out. The types meet structurally in `src/app`.
3. **"Descartar" in the form closes it when the triage opened it.** The form gains an optional `onDiscard`; without it, it still returns to `/contratos`. Focus returns to "Conferir o cadastro". While the form is open, the triage's own "Descartar" is hidden, so the page never offers two actions with the same name.
4. **Saving keeps the S3T09 behavior and refreshes the triage.** The form invalidates the contracts and notices and opens `/contratos`, as before, and gains an optional `onSaved`. The triage passes one that invalidates its own query: the portal keeps queries fresh for 60 seconds, so without it a manager coming back to the triage within a minute would see it still waiting and could send the document again (found in review). Rejected: relying on the next read, which the 60-second stale time delays.
5. **Alerts and notes for both roles.** They describe the document, not an action. Only the action is the GERENTE's.

## Risks / Trade-offs

- [Strict schema before the backend merges] → `contrato` stays `null` on the current backend, which the strict nullable schema accepts. Once the backend sends it, the shape is the one copied from its OpenAPI; a renamed field fails the read instead of showing a wrong contract, as everywhere in the triage.
- [Two documents for one contract] → The server refuses the second save with `DOCUMENTO_JA_CONFIRMADO`; the portal shows its message.

## Migration Plan

Not applicable: no stored data. The screen works before and after the backend merge.

## Open Questions

None.
