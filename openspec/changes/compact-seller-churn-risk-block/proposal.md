## Why

On the salesperson's initial page, the block "Clientes em risco" lists every high-risk client of the portfolio, each over several lines: the name, the portfolio label, the reason and the contact state. With the real churn calculation (21 high-risk clients in production on 11/12/2026, 6 in one salesperson's portfolio), the block pushes the client search far down the page. The PM asked for one line per client, the first five, and a button for the others.

## What Changes

- Each client takes one line: name, reason cut to the line (full text in the title), and the contact state with "Registrar contato". At phone width the reason leaves the line.
- The block shows the first five clients in the API's order. With more, "Ver mais <n> casos" shows the others and becomes "Ver menos".
- The link "Ver todos os clientes em risco" stays.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `churn-risk`: the salesperson's block lists five clients, one line each, with "Ver mais <n> casos".

## Impact

`src/features/churn-risk/components/seller-churn-risk-block.tsx`, `contact-state.tsx` (an inline variant), the messages, and their tests. No API change.
