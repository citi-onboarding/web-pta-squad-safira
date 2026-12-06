## MODIFIED Requirements

### Requirement: Product search

Under "Adicionar produto", a field with the placeholder "Buscar produto por código ou descrição" SHALL search the complete active-product catalog in the browser, as an autocomplete that does not page. It MUST fetch the existing paged endpoint without the search term. It MUST derive the page count from the reported total and page size and MUST refuse catalogs that need more than 50 pages (1,000 products at 20 per page) after the first response, without requesting other pages and MUST NOT present a failed or incomplete load as complete. Match updates SHALL wait 300 ms after the last keystroke. Product descriptions SHALL use accent- and case-insensitive fuzzy matching. ERP codes SHALL use literal matching. The screen SHALL show at most eight products, each with code, description, unit, and table price (columns "Código", "Produto", "Un", "Preço"), a quantity field labelled "Quantidade de <description>" (whole number, minimum 1, starting at 1), and a button "Adicionar" labelled "Adicionar <description>" for screen readers. When more products match it SHALL say "Mostrando <shown> de <total> produtos. Refine a busca para ver mais.". When nothing matches it SHALL say "Nenhum produto ativo encontrado. Produtos inativos no ERP não aparecem.". An empty term SHALL show no results. While the items are locked (while sending and after a send error, FRONT-05), the results kept on screen SHALL lock too: their quantity fields and "Adicionar" buttons are unavailable and nothing is added.

#### Scenario: Search by code or description

- **WHEN** the person types "cabo" and stops for 300 ms
- **THEN** the screen lists the matching products, at most 8, each with "Quantidade de <description>" and "Adicionar <description>"

#### Scenario: Every product shown

- **WHEN** 8 products or fewer match the term
- **THEN** the screen lists them all and does not ask to refine the search

#### Scenario: Nothing found

- **WHEN** no active product matches the term
- **THEN** the screen says "Nenhum produto ativo encontrado. Produtos inativos no ERP não aparecem."

#### Scenario: Search results while the items are locked

- **WHEN** the search results are on screen and the person sends the order
- **THEN** while it is sent, each result's "Quantidade de <description>" and "Adicionar <description>" are unavailable

#### Scenario: Typo in a description

- **WHEN** the user searches "futa" in a catalog containing "Fita isolante"
- **THEN** the product is suggested without a term-based network call

#### Scenario: Catalog at the page limit

- **WHEN** the first page reports 1,000 products at 20 per page
- **THEN** the catalog loads with 50 page requests and a typed code is found

#### Scenario: Bounded catalog load

- **WHEN** the first page reports 1,001 products at 20 per page
- **THEN** the screen reports a load error without fetching a second page

#### Scenario: Catalog changes during the load

- **WHEN** the pages of one catalog load disagree on the total or the page size, or do not add up to the reported total, as during an ERP sync
- **THEN** the portal loads the catalog again once and uses that load when it is consistent; when it is still inconsistent, the search shows its load error instead of a partial catalog

#### Scenario: Local result limit

- **WHEN** ten products match a term
- **THEN** the screen shows eight and prompts the user to refine the search

### Requirement: Adding a product

"Adicionar" SHALL add the product with the quantity typed next to it. A quantity that is not a whole number greater than zero MUST NOT be added, and the screen SHALL say "Quantidade precisa ser um número inteiro maior que zero.". A product already in the order SHALL be summed into its line, and the screen SHALL say "<code> já estava no pedido: quantidade somada (<n>).", with `n` the line's resulting quantity. A new line beyond 50 MUST NOT be added, and the screen SHALL say "Um pedido tem no máximo 50 itens (RN-06)."; summing into an existing line SHALL still work with 50 lines.

#### Scenario: Add a product

- **WHEN** the person adds 2 of P9001
- **THEN** the item table has a line for P9001 with quantity 2 and the search term and results remain visible

#### Scenario: Invalid quantity in the search

- **WHEN** the person types 0 (or 1.5) next to a product and presses "Adicionar"
- **THEN** nothing is added and the screen says "Quantidade precisa ser um número inteiro maior que zero."

#### Scenario: Repeated product

- **WHEN** P9001 has quantity 2 and the person adds 3 of P9001
- **THEN** the line of P9001 has quantity 5 and the screen says "P9001 já estava no pedido: quantidade somada (5)." The search term and results remain visible.

#### Scenario: Fifty-first line

- **WHEN** the order has 50 lines and the person adds a product that is not in it
- **THEN** nothing is added and the screen says "Um pedido tem no máximo 50 itens (RN-06)."

#### Scenario: Summing at fifty lines

- **WHEN** the order has 50 lines and the person adds a product already in it
- **THEN** its line's quantity is summed and the order still has 50 lines

#### Scenario: Clear the retained term

- **WHEN** the person uses the clear control
- **THEN** the term and result list clear and the order items remain

### Requirement: Phone layout

At 390 px wide the screen SHALL fit without horizontal scrolling, and a bar at the bottom SHALL show "Total <value>", "Disponível <value>" (the available limit), and the button "Enviar", disabled under the same rules as "Enviar ao ERP".

The item cards SHALL align Código, Produto and Un with their values, group price and quantity compactly, and place the remove control alongside the subtotal. A divider SHALL separate the product data from "Preço de tabela", and another SHALL separate the quantity from "Subtotal".

Each item's quantity field SHALL offer a control to increase it by one, labelled "Aumentar quantidade de <description>", and one to decrease it by one, labelled "Diminuir quantidade de <description>", on the phone card, as buttons beside the field at least 40 px wide and high (the touch target of `DESIGN.md`). On larger screens the items table keeps the browser's own number arrows and its previous width, so it fits a 1280 px laptop without scrolling sideways. Decreasing MUST be unavailable at 1 and increasing MUST be unavailable at 9999. Both MUST be unavailable while the items are locked (while sending and after a send error, FRONT-05). A change through these controls SHALL be saved like a typed quantity.

#### Scenario: Bottom bar

- **WHEN** the order has a total of R$ 579,80 and an available limit of R$ 12.000,00
- **THEN** the bottom bar shows "Total R$ 579,80", "Disponível R$ 12.000,00", and "Enviar"

#### Scenario: Bottom bar disabled

- **WHEN** the order has no items
- **THEN** "Enviar" in the bottom bar is disabled

#### Scenario: Quantity controls

- **WHEN** an item has quantity 2 and the person uses "Aumentar quantidade de <description>"
- **THEN** the quantity becomes 3 and the order is saved with 3

#### Scenario: Quantity controls at the limits

- **WHEN** an item has quantity 1
- **THEN** "Diminuir quantidade de <description>" is unavailable, and at 9999 "Aumentar quantidade de <description>" is unavailable

#### Scenario: Quantity controls while the items are locked

- **WHEN** the order is being sent or is in `ERRO_DE_ENVIO`
- **THEN** "Diminuir quantidade de <description>" and "Aumentar quantidade de <description>" are unavailable, like the quantity field and "Remover"

#### Scenario: Quantity controls as touch targets

- **WHEN** the order screen shows an item in the phone card at 390 px
- **THEN** "Diminuir quantidade de <description>" and "Aumentar quantidade de <description>" are each at least 40 × 40 px

#### Scenario: Items table on a laptop

- **WHEN** the order screen shows items at 1280 px wide
- **THEN** the items table fits its container without scrolling sideways, and each quantity field keeps the browser's own number arrows instead of the phone buttons

#### Scenario: Card dividers

- **WHEN** an order with an item is viewed at 390 px
- **THEN** a divider sits above "Preço de tabela" and another above "Subtotal"

#### Scenario: Compact card in both themes

- **WHEN** an order with an item is viewed at 390 px in light or dark theme
- **THEN** labels align with their values, the remove button aligns with the subtotal, and the card has neither horizontal overflow nor accessibility violations
