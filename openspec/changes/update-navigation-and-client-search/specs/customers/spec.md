## ADDED Requirements

### Requirement: Whole portfolio loaded once

When the client list opens, the portal SHALL load every client of the signed-in user's portfolio that the API returns, across all its pages, and SHALL announce that it is loading only while that load is in progress. After it, searching and changing pages MUST NOT ask the API again nor show the loading state. If any page of the portfolio fails, the portal MUST NOT show a partial list; it SHALL show "Não foi possível carregar os clientes. Tente de novo." with "Tentar de novo", which loads the whole portfolio again.

#### Scenario: Portfolio larger than one API page

- **WHEN** a sales manager opens "Clientes" and the API returns 122 clients in pages of 60
- **THEN** the portal asks the API for its three pages and can list all 122 clients, including the two that only the third page brings

#### Scenario: Searching after the load

- **WHEN** the portfolio has loaded and the salesperson types "jaçanã" and then "serrano"
- **THEN** the list changes for each term without a new request to the API and without the loading state

#### Scenario: One page of the portfolio fails

- **WHEN** the API returns the first page of the portfolio and fails on the second
- **THEN** the portal shows "Não foi possível carregar os clientes. Tente de novo." and no client, and "Tentar de novo" asks for the whole portfolio again

### Requirement: Search tolerant to typing mistakes

The portal SHALL find a client by its company name even when the term has a wrong, missing or extra letter, has no accents, uses other letter case, or has the words in another order. Every word of the term SHALL be found in the name, so each word narrows the list, and the names that contain the term as typed SHALL come first, then the others closest first. A term that is a client code SHALL list only the clients whose code contains it, ignoring letter case. A term made only of digits and CNPJ punctuation, with at least 3 digits, SHALL list only the clients whose CNPJ digits contain the term's digits. Codes and CNPJs MUST NOT match approximately. A term that matches no client SHALL show "Nenhum cliente encontrado na sua busca.".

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

#### Scenario: No more "Refine a busca"

- **WHEN** the portfolio has more clients than one page
- **THEN** the portal never shows "Refine a busca."
