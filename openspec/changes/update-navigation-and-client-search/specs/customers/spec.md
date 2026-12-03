## ADDED Requirements

### Requirement: Whole portfolio loaded once

When the client list opens, the portal SHALL load every client of the signed-in user's portfolio that the API returns, across all its pages, and SHALL announce that it is loading only while that load is in progress. After it, searching and changing pages MUST NOT ask the API again nor show the loading state. The same client SHALL be listed once even if the API brings it in two pages. The portal MUST NOT show a partial list: if any page fails, or if the pages do not add up to the total the API reported (the portfolio changed during the load), it SHALL load the whole portfolio again once and, if that fails too, show "Não foi possível carregar os clientes. Tente de novo." with "Tentar de novo", which loads it again. When the list is already on the screen and a later reload fails, the list SHALL stay. A portfolio of more than 3,000 clients SHALL not be loaded: the portal SHALL say "A carteira tem mais clientes do que o portal consegue buscar. Avise a equipe de TI." without "Tentar de novo".

#### Scenario: Portfolio larger than one API page

- **WHEN** a sales manager opens "Clientes" and the API returns 122 clients in pages of 60
- **THEN** the portal asks the API for its three pages and can list all 122 clients, including the two that only the third page brings

#### Scenario: Searching after the load

- **WHEN** the portfolio has loaded and the salesperson types "jaçanã" and then "serrano"
- **THEN** the list changes for each term without a new request to the API and without the loading state

#### Scenario: A client in two pages

- **WHEN** a synchronization moves a client from the first page to the second between the two requests
- **THEN** the client is listed once

#### Scenario: A client missing between two pages

- **WHEN** a synchronization removes a client between the two requests, so the pages bring fewer clients than the total, and the next load adds up
- **THEN** the portal loads the portfolio again and lists every client

#### Scenario: A reload fails with the list on the screen

- **WHEN** the list is shown and a later reload of the portfolio fails
- **THEN** the list stays on the screen

#### Scenario: Portfolio too large to search in the browser

- **WHEN** the API reports more than 3,000 clients
- **THEN** the portal asks for no other page and says "A carteira tem mais clientes do que o portal consegue buscar. Avise a equipe de TI." without "Tentar de novo"

#### Scenario: One page of the portfolio fails

- **WHEN** the API returns the first page of the portfolio and fails on the second
- **THEN** the portal shows "Não foi possível carregar os clientes. Tente de novo." and no client, and "Tentar de novo" asks for the whole portfolio again

### Requirement: Search tolerant to typing mistakes

The portal SHALL find a client by its company name even when the term has a wrong, missing or extra letter, has no accents, uses other letter case, or has the words in another order. Every word of the term SHALL be found in the name, so each word narrows the list, and the names that contain the term as typed SHALL come first, then the others closest first. A term that is a client code SHALL list only the clients whose code contains it, ignoring letter case. A term made only of digits and CNPJ punctuation SHALL list the clients whose code contains its digits and, from 3 digits, the clients whose CNPJ digits contain them. A term without letters or digits, such as "-" or "/", SHALL match no client. "S.A.", "S/A" and "SA" SHALL be the same in the term and in the name. Codes and CNPJs MUST NOT match approximately. A term that matches no client SHALL show "Nenhum cliente encontrado na sua busca.".

#### Scenario: Wrong and missing letters in the name

- **WHEN** the manager searches "comercal jacana"
- **THEN** "Comercial Jaçanã Ltda" is the first client listed

#### Scenario: Words in another order

- **WHEN** the manager searches "jaçanã comercial"
- **THEN** "Comercial Jaçanã Ltda" is listed

#### Scenario: Each word narrows the list

- **WHEN** the manager searches "laranjal" and then "laranjal ltda", and the portfolio has "Distribuidora Laranjal Ltda" and "Distribuidora Laranjal EIRELI"
- **THEN** "laranjal" lists both and "laranjal ltda" lists only "Distribuidora Laranjal Ltda"

#### Scenario: Mistakes in every word

- **WHEN** the manager searches "eletrica ventani"
- **THEN** the list shows only "Elétrica Ventania ME"

#### Scenario: Code

- **WHEN** the manager searches "c0059"
- **THEN** the list shows only C0059, "Comercial Jaçanã Ltda"

#### Scenario: CNPJ with or without punctuation

- **WHEN** the manager searches "30.553.362/0001-70" and then "30553362000170"
- **THEN** each search lists only "Comercial Jaçanã Ltda"

#### Scenario: A CNPJ with one wrong digit

- **WHEN** the manager searches "30.553.362/0001-71", a CNPJ that no client has
- **THEN** the portal shows "Nenhum cliente encontrado na sua busca." and does not list a client with a similar CNPJ

#### Scenario: Digits of a code

- **WHEN** the manager searches "0059"
- **THEN** C0059, "Comercial Jaçanã Ltda", is listed

#### Scenario: Punctuation only

- **WHEN** the manager searches "-", "/" or ".."
- **THEN** the portal shows "Nenhum cliente encontrado na sua busca."

#### Scenario: S.A. written in another way

- **WHEN** the manager searches "comercial serrano sa" and then "s/a"
- **THEN** the first lists "Comercial Serrano S.A." and the second lists every company whose name ends in "S.A." and only the few other names that contain "sa", such as "Construtora Sabiá Ltda", not most of the portfolio

#### Scenario: Nothing close

- **WHEN** the manager searches "xyzwq"
- **THEN** the portal shows "Nenhum cliente encontrado na sua busca."

### Requirement: Client list in pages of 25

The client list SHALL show at most 25 clients per page: without a term in company name order, with a term closest first. When there are more than 25 clients, it SHALL show the pagination of the design system; with 25 or fewer it SHALL not. It MUST NOT show the range of the clients shown ("Mostrando 26–50 de 122"): the pagination already says where the person is (decided by the developer on 02/12/2026). The salesperson's scope text SHALL count the clients that match ("Mostrando só a sua carteira (N clientes)."). The page SHALL be kept in the address with the term, so reloading or coming back from a profile shows the same term and page. A new term SHALL go back to the first page. A page number that is not a whole number of 1 or more SHALL show the first page, and one after the last SHALL show the last page.

#### Scenario: First page

- **WHEN** a sales manager opens "Clientes" with 122 clients in the portfolio
- **THEN** the list shows the first 25 clients in name order and pages 1 to 5 with 1 marked as current

#### Scenario: Next page

- **WHEN** the manager chooses "Próxima" on page 1
- **THEN** the list shows clients 26 to 50, page 2 is marked as current, and the address has `pagina=2`

#### Scenario: Last page

- **WHEN** the manager opens page 5
- **THEN** the list shows clients 101 to 122 and "Próxima" is not available

#### Scenario: One page only

- **WHEN** salesperson Patrícia's search matches 18 clients
- **THEN** the list shows the 18 clients, "Mostrando só a sua carteira (18 clientes).", and no pagination

#### Scenario: New term goes back to the first page

- **WHEN** the manager is on page 3 and searches "distribuidora"
- **THEN** the list shows the first page of the results and the address has no `pagina`

#### Scenario: Coming back from a profile

- **WHEN** the manager searched "distribuidora", went to page 2, opened a client and used "← Clientes"
- **THEN** the field shows "distribuidora" and the list is on page 2 of the same results

#### Scenario: Page number out of range

- **WHEN** the manager opens `/clientes?pagina=0`, `/clientes?pagina=abc` or `/clientes?pagina=99`
- **THEN** the first two show page 1 and the last shows page 5

#### Scenario: Browser back after a new term

- **WHEN** the manager searched "constru", went to page 2, typed "comercial" and pressed the browser back button
- **THEN** the field shows "constru" and the list shows the first page of "constru", and the address stays on "constru"

#### Scenario: A term typed just before a page change

- **WHEN** the manager types "serrano" and chooses "Próxima" before the search pause ends
- **THEN** the field keeps "serrano" and the list shows the first page of "serrano"

#### Scenario: No more "Refine a busca"

- **WHEN** the portfolio has more clients than one page
- **THEN** the portal never shows "Refine a busca."

## MODIFIED Requirements

### Requirement: Client list on opening

When the list opens without a search, the portal SHALL show the clients of the signed-in user's portfolio in company name order, without asking for a term. For a salesperson it SHALL say "Mostrando só a sua carteira (N clientes)." with N the number of clients that match the search (the whole portfolio when there is no term), and "Mostrando só a sua carteira (1 cliente)." when N is 1; for the other roles it SHALL say "Clientes de todas as carteiras.".

#### Scenario: Salesperson opens the list

- **WHEN** salesperson Patrícia opens "Clientes" and her portfolio has 28 clients
- **THEN** the list shows her clients in name order and the text "Mostrando só a sua carteira (28 clientes)."

#### Scenario: Salesperson search with a single result

- **WHEN** salesperson Patrícia searches "92.445.886/0001-03" and one client of her portfolio matches
- **THEN** the list shows the text "Mostrando só a sua carteira (1 cliente)." in the singular

#### Scenario: Manager opens the list

- **WHEN** a sales manager opens "Clientes"
- **THEN** the list shows the clients of all portfolios and the text "Clientes de todas as carteiras."

### Requirement: Search while typing

The portal SHALL search the term typed in the field "Buscar por nome, código ou CNPJ (com ou sem pontuação)" after the person stops typing for a short pause, without a button, among the clients of the portfolio already loaded, without a request to the API per term. Clearing the field SHALL show the whole portfolio again. The term SHALL be kept in the page address, so reloading the page or coming back from a profile shows the same search.

#### Scenario: Searching by part of the name

- **WHEN** the salesperson types "exemplo" and stops typing
- **THEN** the list shows the clients of the portfolio whose name matches "exemplo", without a new request to the API

#### Scenario: Name, code, and CNPJ find the same client

- **WHEN** the salesperson searches, one at a time, for "exemplo", "C9001", "11.222.333/0001-81", and "11222333000181"
- **THEN** each search lists the same client

#### Scenario: Typing quickly

- **WHEN** the salesperson types "exe" and, before the pause, completes "exemplo"
- **THEN** the list and the address change only for "exemplo"

#### Scenario: Coming back from a profile

- **WHEN** the salesperson searched for "exemplo", opened a client, and used "← Clientes"
- **THEN** the field shows "exemplo" and the list shows the same results

#### Scenario: Clearing the search

- **WHEN** the salesperson clears the field
- **THEN** the list shows the whole portfolio again

#### Scenario: The field follows the address

- **WHEN** the salesperson is on the search for "exemplo" and chooses "Clientes" in the menu
- **THEN** the field is empty and the list shows the whole portfolio

### Requirement: Client list states

The list SHALL announce that it is loading while it loads the portfolio, and MUST NOT announce it nor hide the list when the person searches or changes pages. When the portfolio has no client and there is no term, it SHALL show "Nenhum cliente na sua carteira." for VENDEDOR and "Nenhum cliente cadastrado." for GERENTE and FINANCEIRO. When no client matches the term, it SHALL show "Nenhum cliente encontrado na sua busca.". When more clients match than one page holds, it SHALL show the pagination and MUST NOT ask the person to refine the search. When the API fails, it SHALL show a message that says what happened, without technical codes, and a "Tentar de novo" action that asks again.

#### Scenario: Waiting for the API

- **WHEN** the list is loading the portfolio
- **THEN** the portal shows that it is loading

#### Scenario: Waiting for a new search

- **WHEN** the salesperson already sees the results for "exemplo" and searches for "não existe"
- **THEN** the portal does not show the loading state and shows "Nenhum cliente encontrado na sua busca." after the pause

#### Scenario: Empty portfolio

- **WHEN** the API returns no client
- **THEN** the portal shows "Nenhum cliente na sua carteira." for a salesperson and "Nenhum cliente cadastrado." for a sales manager

#### Scenario: No client found

- **WHEN** no client of the portfolio matches "não existe"
- **THEN** the portal shows "Nenhum cliente encontrado na sua busca."

#### Scenario: More matches than shown

- **WHEN** the portfolio has 122 clients and there is no term
- **THEN** the portal shows the first 25 clients and the pagination, and no "Refine a busca."

#### Scenario: API failure

- **WHEN** the API answers with a server error
- **THEN** the portal shows "Não foi possível carregar os clientes. Tente de novo." and "Tentar de novo" asks the API again
