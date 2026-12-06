## ADDED Requirements

### Requirement: Orders in the customer profile

The profile SHALL show the block "Pedidos deste cliente no portal" with the client's five most recent orders in the portal, as the API returns them for the signed-in user (RN-08): "#<numero>" linking to the order page for VENDEDOR, GERENTE, and FINANCEIRO, the date (`dd/mm/aaaa`, Recife time), the status chip, and the total in reais. When the client has more than five orders, it SHALL say "Mostrando os 5 mais recentes de <total>." When the client has none, it SHALL say "Nenhum pedido no portal ainda.". The block SHALL show "Última compra em dd/mm/aaaa" from the profile's last order date when the API returns one (the client's latest billed purchase from any origin, ERP or spreadsheet, RN-17, so it may predate any portal order), read as a calendar day in UTC, because the API sends that date as the day at midnight UTC (the latest issue date of the client's titles, BACK-10 PR #42); reading it in Recife time would show the day before. While the orders load it SHALL show "Carregando pedidos…", and on a failure "Não foi possível carregar os pedidos. Tente de novo." with "Tentar de novo", without hiding the rest of the profile.

#### Scenario: Client with orders

- **WHEN** the salesperson opens the profile of "Construtora Exemplo Ltda" (C9001) and the API returns orders 15 and 12 for that client
- **THEN** the block shows "#15" and "#12", each with its date, status chip, and total, and "#12" links to the page of order 12

#### Scenario: More than five orders

- **WHEN** the API reports 8 orders for the client
- **THEN** the block shows the 5 most recent and "Mostrando os 5 mais recentes de 8."

#### Scenario: No order in the portal yet

- **WHEN** the API returns an empty page for the client, which is also its answer for a client outside the signed-in user's portfolio (no 404)
- **THEN** the profile shows "Pedidos deste cliente no portal" and "Nenhum pedido no portal ainda."

#### Scenario: Last order date

- **WHEN** the profile returns `ultimoPedidoEm` "2026-11-20T00:00:00.000Z"
- **THEN** the block shows "Última compra em 20/11/2026", not 19/11/2026

#### Scenario: Orders fail to load

- **WHEN** the API answers 500 for the client's orders
- **THEN** the block shows "Não foi possível carregar os pedidos. Tente de novo." and "Tentar de novo", and the rest of the profile is still shown

#### Scenario: Finance follows a customer order

- **WHEN** someone from finance opens the profile of "Construtora Exemplo Ltda" and the API returns order 12
- **THEN** the block shows "#12" with its date, status chip, and total, and "#12" links to the read-only order page. The profile offers no order creation action

## REMOVED Requirements

### Requirement: Client orders in the portal

**Reason**: The old customer profile requirement displays the order number as plain text for FINANCEIRO.
**Migration**: Use "Orders in the customer profile". It preserves the existing list, dates, and states and links finance to the read-only detail.
