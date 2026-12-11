## MODIFIED Requirements

### Requirement: Note on what the agent does

Below the agent's steps the result SHALL read "O agente lê o documento e só consulta dados: o cadastro de clientes, pelo CNPJ ou pelo nome; num pedido, o catálogo de produtos, a situação, o crédito e os títulos vencidos do cliente; num contrato, se o número já está cadastrado. Ele não grava, não envia e não aprova nada, e o portal confere tudo de novo. Cada triagem fica registrada com estes passos.", which names the read-only tools the agent is offered in each request.

#### Scenario: New note

- **WHEN** a result opens
- **THEN** the note reads exactly the text above

## ADDED Requirements

### Requirement: Total above the limit follows the review

The order review SHALL show "O total de {total} supera o limite disponível de {limite}." when the total at the ERP price of the order as reviewed so far is above the customer's available limit, and SHALL NOT show it otherwise, whatever the server computed before the review. The total SHALL be the one the page shows as "Total pelo preço do ERP". Without an available limit, the alert SHALL NOT be shown.

#### Scenario: Review brings the total above the limit

- **WHEN** the server read the order below the limit and the person raises a quantity until the ERP total passes the limit
- **THEN** the alert appears with the new total and the limit

#### Scenario: Review brings the total under the limit

- **WHEN** the server read the order above the limit and the person removes items until the ERP total is under the limit
- **THEN** the alert is no longer shown

### Requirement: Inactive product blocks the confirmation

"Confirmar e montar o pedido" SHALL stay disabled while any kept line has an inactive product (RN-04), with the reason "O produto {código} está inativo no ERP. Escolha outro produto ou tire o item.". The server refuses such an order too.

#### Scenario: Kept line with an inactive product

- **WHEN** a kept item has a product the server marks inactive
- **THEN** the confirmation is disabled with that reason

### Requirement: Document total includes a confirmed sum

When the person confirms the sum of an item that joins document lines, and the server sends each line (`linhas`) with a printed unit price in the product's unit, the total at the document's prices SHALL include that item as the sum of each line's printed price times its quantity. An adjusted sum, a line without a printed price, a line in another unit, or a server that does not send the lines SHALL leave the item out of that total, counted as left out, as before.

#### Scenario: Confirmed sum with each line's price

- **WHEN** an item joins "3 UN" at R$ 25,00 and "2 UN" at R$ 23,00, and the person confirms the sum
- **THEN** the document total includes R$ 121,00 for that item and leaves nothing out

#### Scenario: Adjusted sum

- **WHEN** the person adjusts the quantity of that item instead of confirming the sum
- **THEN** the item is left out of the document total and counted as left out
