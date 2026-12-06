## MODIFIED Requirements

### Requirement: Credit summary

The profile SHALL show the available credit in reais as the most prominent value, the sum "Limite de crédito − Em aberto − Vencido − Pedidos enviados não faturados = Disponível" with each value in reais as returned by the API (RN-01, RN-13, and the unbilled orders of BACK-07), and a bar of how much of the limit is used, counting the open, overdue, and unbilled amounts. A negative available credit SHALL be shown with a minus sign and the text "Acima do limite", never by color alone.

#### Scenario: Client with open and overdue receivables

- **WHEN** the API returns a limit of 2000000, open 500000, overdue 300000, unbilled orders 0, and available 1200000 cents
- **THEN** the profile shows "R$ 12.000,00" as available, and "R$ 20.000,00", "R$ 5.000,00", "R$ 3.000,00", and "R$ 0,00" in the sum

#### Scenario: Client with unbilled orders

- **WHEN** the API returns a limit of 2000000, open 500000, overdue 300000, unbilled orders 150000, and available 1050000 cents
- **THEN** the sum shows "− Pedidos enviados não faturados" with "R$ 1.500,00" and "R$ 10.500,00" as available

#### Scenario: Available credit matches the API

- **WHEN** the API returns an available credit of 987654 cents
- **THEN** the profile shows "R$ 9.876,54", the value calculated by the back end, without recalculating it

#### Scenario: Client above the limit

- **WHEN** the API returns an available credit of -250000 cents
- **THEN** the profile shows "-R$ 2.500,00" and "Acima do limite"
