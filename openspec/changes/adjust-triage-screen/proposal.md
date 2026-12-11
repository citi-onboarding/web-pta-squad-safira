## Why

FRONT-08 (S3T19) fixes gaps in the triage review: a chosen file cannot be removed, a confirmed sum cannot be undone or adjusted, totals and document prices are not shown before the order is built, and blocking alerts look like plain information. The fields already sent by the back end are enough, except for the total of merged lines (design, Follow-ups).

## What Changes

- Remove a chosen file before sending it, and choose the same file again.
- Undo or adjust a confirmed sum.
- Show the order total at the ERP price beside the available credit (US-025).
- Compare each item's document price with the ERP price, and total the document prices.
- Show price and inactive-product alerts on their item, and blocking alerts in the error tone.
- Name the right reason when a quantity needs review with matching units, and write "1 rolo" in the singular.
- Replace the note on what the agent does.
- Keep the document in view while the result scrolls on large screens, filling its column.
- Compare units with the server's equivalences.
- Keep the keyboard focus after the file removal and the sum actions.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `triage`: Added requirements on top of `add-triage-screen`, which is not archived yet, so there is no main `triage` spec.

## Impact

- **Business:** the seller sees blocking problems, totals, and price differences before confirming. The document price is only a comparison: the order keeps the ERP price (RN-05).
- **Security:** no new permission, data, or secret. Document text stays plain text.
- **API contract:** unchanged. Only fields already validated by the triage schema are read, and `PUT /pedidos/:id/itens` sends the same body.

## Scope

In scope: the triage feature in `src/features/triage`, its route tests, and `e2e/triage.spec.ts`.

Out of scope: back end, environment, Docker, deploy, the order screen, shared components, and files of other tasks.
