## ADDED Requirements

### Requirement: Removing a chosen file

After a file is chosen, the page SHALL offer "Remover arquivo" beside its name and "Enviar documento". It SHALL be a secondary button, drop the file without sending it, and move the keyboard focus to the file control, and the same file SHALL be choosable again.

#### Scenario: Remove and choose again

- **WHEN** the salesperson chooses a PDF, selects "Remover arquivo", and chooses the same file again
- **THEN** after the removal the name and "Enviar documento" are gone, nothing was sent, and the focus is on the file control, and after the new choice they show again

### Requirement: Reviewing a merged sum

A merged item SHALL offer "Confirmo a soma" and "Ajustar quantidade". After the confirmation it SHALL read "Soma confirmada: {n} {unidade}" with "Desfazer". "Ajustar quantidade" SHALL open the field "Quantidade de {trecho}", filled with the sum, with the same limits as a unit review. A valid adjusted quantity SHALL resolve the item and be the one sent with the order. "Desfazer" SHALL return the item to the unconfirmed sum.

"Ajustar quantidade" SHALL be a secondary button, like "Confirmo a soma". After it, the keyboard focus SHALL be on the quantity field. After "Confirmo a soma" and "Desfazer", the focus SHALL be on the button that takes its place.

#### Scenario: Sum confirmed

- **WHEN** an item sums 5 UN and the salesperson selects "Confirmo a soma"
- **THEN** it reads "Soma confirmada: 5 UN" with "Desfazer" and shows "Conferido"

#### Scenario: Sum undone

- **WHEN** the salesperson selects "Desfazer" on a confirmed sum
- **THEN** the item is pending again and offers "Confirmo a soma"

#### Scenario: Focus after confirming and undoing

- **WHEN** the salesperson selects "Confirmo a soma" and then "Desfazer" with the keyboard
- **THEN** the focus is on "Desfazer" and then on "Confirmo a soma"

#### Scenario: Focus on the adjusted quantity

- **WHEN** the salesperson selects "Ajustar quantidade"
- **THEN** the focus is on the quantity field

#### Scenario: Sum adjusted

- **WHEN** the salesperson selects "Ajustar quantidade" on a sum of 5, replaces 5 with 4, and confirms the order
- **THEN** the field starts with "5", the item shows 4 UN as "Conferido", and the server receives 4

### Requirement: Order total at the ERP price

While the triage awaits confirmation, the result SHALL read "Total pelo preço do ERP: {valor}", beside the available credit and before the confirmation. Like the prototype, the total SHALL follow the review: each kept line's quantity times the ERP table price of its product (the matched one or the one the person chose), without removed items and lines that still have no product or valid quantity.

#### Scenario: ERP total

- **WHEN** the result opens with a total of 24450 cents and R$ 12.500,00 available
- **THEN** the client section reads "Total pelo preço do ERP: R$ 244,50" and "Limite disponível: R$ 12.500,00"

#### Scenario: ERP total follows the review

- **WHEN** the person types 3 as the quantity of a cable at R$ 289,00 still to review
- **THEN** the ERP total grows from R$ 244,50 to R$ 1.111,50

### Requirement: Item alerts on their line

A price-difference or inactive-product alert with a position SHALL show with the item of the same position, and not at the top of the items. Alerts without a position, or whose position matches no item, SHALL stay at the top.

#### Scenario: Price alert on its item

- **WHEN** the order has a `PRECO_DIFERENTE_DO_ERP` alert for the second item
- **THEN** its text shows with the second item only

#### Scenario: Inactive product alert on its item

- **WHEN** the order has a `PRODUTO_INATIVO` alert for the third item
- **THEN** its text shows with the third item only

#### Scenario: Alert about the whole order

- **WHEN** an alert has no position
- **THEN** its text shows at the top of the items

### Requirement: Tone of the alerts

Alerts of a blocked client, inactive client, expired contract, inactive product, and total above the credit SHALL show in the error tone. Similar name, overdue invoices, price difference, and the other categories SHALL show as information. Every alert keeps its icon and text.

#### Scenario: Each blocking category

- **WHEN** the result has `CLIENTE_BLOQUEADO`, `CLIENTE_INATIVO`, `CONTRATO_VENCIDO`, `PRODUTO_INATIVO`, or `TOTAL_ACIMA_DO_LIMITE`
- **THEN** that alert is shown as an error

#### Scenario: Informative categories

- **WHEN** the result has `NOME_PARECIDO`, `TITULOS_VENCIDOS`, or `PRECO_DIFERENTE_DO_ERP`
- **THEN** that alert is shown as information

### Requirement: Equivalent units

The page SHALL compare a document unit with a product unit as the server does: ignoring case, accents, dots, and outer spaces, and taking UND, UNID, UNIDADE, UNIDADES, PC, PECA, and PECAS as UN; MT, MTS, METRO, and METROS as M; ROLO and ROLOS as RL; and CAIXA and CAIXAS as CX. A missing document unit equals none. This applies to the quantity review reason and to the price comparison.

#### Scenario: Equivalent unit

- **WHEN** an item to review asks for "PC" at R$ 13,70 and the product is sold in "UN" at R$ 12,50
- **THEN** it reads the quantity text and "R$ 1,20 a mais no PDF", without "por PC"

### Requirement: Reason of a quantity review

When the document unit is equivalent to the product unit, a quantity review SHALL read "Quantidade precisa de revisão: o pedido aceita de 1 a 9.999 {unidade}, sem fração. Informe a quantidade em {unidade}.". The unit mismatch text SHALL show only when the units differ (RN-06).

#### Scenario: Same unit

- **WHEN** an item to review asks for "un" and the product is sold in "UN"
- **THEN** it reads the quantity text with "UN" and not "Unidade não bate"

#### Scenario: Different unit

- **WHEN** an item to review asks for "M" and the product is sold in "RL"
- **THEN** it reads the unit mismatch text and not the quantity text

### Requirement: Roll conversion wording

The roll conversion SHALL write "rolo" for 1 and "rolos" from 2.

#### Scenario: One roll

- **WHEN** 4 m are asked and the roll has 5 m
- **THEN** it reads "Cliente pediu 4 m: 1 rolo de 5 m (arredondado para cima). Avise o cliente."

#### Scenario: Two rolls

- **WHEN** 8 m are asked and the roll has 5 m
- **THEN** it reads "Cliente pediu 8 m: 2 rolos de 5 m (arredondado para cima). Avise o cliente."

### Requirement: Note on what the agent does

Below the agent's steps the result SHALL read "O agente só consulta o cadastro de clientes, pelo CNPJ ou pelo nome. Produtos, crédito, títulos e contratos são conferidos pelo portal. Ele não grava, não envia e não aprova nada. Cada triagem fica registrada com estes passos.".

#### Scenario: New note

- **WHEN** a result opens
- **THEN** the note reads exactly the text above

### Requirement: Document kept in view

On large screens the document SHALL stay beside the result and in view while the page scrolls. The viewer SHALL fill the width of its column and the height of the screen minus the fixed header and the spacing, and ask the browser to fit the page to that width. Below large screens it SHALL keep a fixed height. At 390 px the document SHALL remain above the result and scroll with the page.

#### Scenario: Desktop

- **WHEN** a long order result is scrolled on a desktop screen
- **THEN** the document stays in view beside the result, with no accessibility violations

#### Scenario: Tall desktop

- **WHEN** the result opens on a screen 1200 px high
- **THEN** the viewer is as wide as its column and 1064 px high

#### Scenario: Phone

- **WHEN** the result is viewed and scrolled at 390 px
- **THEN** the document scrolls with the page, with no horizontal scrolling and no accessibility violations

### Requirement: Document price beside the ERP price

Each item linked to a catalog product SHALL read "Preço no PDF" with the document price, or "—" without one, and "Preço no ERP" with the table price. With both prices in the same unit it SHALL state the difference in words: "{valor} a mais no PDF", "{valor} a menos no PDF", or "Mesmo preço". With a different unit it SHALL show the document price with its unit and state no difference. The comparison SHALL not change the price or the items of the order (RN-05).

#### Scenario: Higher on the PDF

- **WHEN** the document price is R$ 13,70 and the ERP price R$ 12,50
- **THEN** the item reads "R$ 1,20 a mais no PDF"

#### Scenario: Lower on the PDF

- **WHEN** the document price is R$ 11,70 and the ERP price R$ 12,50
- **THEN** the item reads "R$ 0,80 a menos no PDF"

#### Scenario: Same price

- **WHEN** both prices are R$ 12,50
- **THEN** the item reads "Mesmo preço"

#### Scenario: No price on the PDF

- **WHEN** the item has no document price
- **THEN** "Preço no PDF" reads "—" and no difference is stated

#### Scenario: Another unit

- **WHEN** the document price is R$ 2,00 in "M" and the product is sold in "RL"
- **THEN** the item reads "R$ 2,00 por M" and no difference is stated

### Requirement: Order total at the document price

Below the ERP total the result SHALL read "Total pelo preço do PDF: {valor}", the sum of document price times checked quantity of the items with both prices in the same unit that came from a single document line. An item that merges more than one line SHALL not enter the sum, even when confirmed or adjusted, and SHALL keep its price comparison on its line. Removed items SHALL not count. When any remaining item is left out of the sum, it SHALL also read "parcial: {n} item sem preço comparável no PDF" for one item, or "itens" for more.

#### Scenario: Complete total

- **WHEN** the items are 10 at R$ 13,70 and 5 at R$ 23,90 on the PDF, all checked and in the product's unit
- **THEN** it reads "Total pelo preço do PDF: R$ 256,50" without "parcial"

#### Scenario: Partial total

- **WHEN** one item has 10 at R$ 13,70 and another has no document price
- **THEN** it reads "Total pelo preço do PDF: R$ 137,00" and "parcial: 1 item sem preço comparável no PDF"

#### Scenario: Sum of document lines

- **WHEN** one item has 10 at R$ 13,70 and another merges two lines and has its sum confirmed
- **THEN** it reads "Total pelo preço do PDF: R$ 137,00" and "parcial: 1 item sem preço comparável no PDF"

#### Scenario: Removed item

- **WHEN** the salesperson removes an item without a match
- **THEN** it leaves the "parcial" count
