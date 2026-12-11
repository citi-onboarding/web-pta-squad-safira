## Context

See proposal.md. The contract state is a single server field; the order requirements it extends still live in unarchived changes, so the delta only adds requirements.

## Goals / Non-Goals

**Goals:** one warning text and one look across the three screens, driven only by the API.

**Non-Goals:** expiry calculation, polling for renewals, changes to the shared banner tones.

## Decisions

- The warning text lives in `src/shared/lib/expired-contract.ts`, and its banner in `src/shared/components/ui/`, because `customers` and `orders` both show it and a feature does not import another.
- The status rule (which orders warn) lives in `orders`, used by the order screen and the order page.
- The refusal renders the same component with the refusal's date only when the order on screen does not already warn, which keeps a single banner and still covers a failed re-read.
- The tone is `info`: `DESIGN.md` has no tone for a warning that blocks an action, and keeps red for errors. Rejected: `error`, and a new warning tone (a design system change outside this card).
- No ADR: local and reversible.

## Risks / Trade-offs

- A renewal made while the screen is open only releases the send when the order is read again → reloading or returning to the screen reads it.
- The fields are required, so an older backend would fail validation → deploy after backend 339410f.
- At 390 px the full reason does not fit the fixed phone bar → the bar shows the short "Contrato vencido: envio bloqueado." as a third line, within the space the screen already reserves for it.
