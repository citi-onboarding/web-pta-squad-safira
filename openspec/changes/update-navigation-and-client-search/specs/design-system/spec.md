## ADDED Requirements

### Requirement: Menu always in view

On screens 768 px wide or more, the header and the side menu SHALL stay in place while the person scrolls, and only the content SHALL move, so every menu entry and "Sair" are visible without scrolling. Opening another page SHALL show it from its top, and the browser back button SHALL return to where the person was on the previous page. On narrower screens, such as a 390 px phone, the header SHALL scroll away with the content and only the bar with the menu select and "Sair" SHALL stay at the top, so "Sair" is always in view without taking much of the screen.

#### Scenario: Long page on a laptop

- **WHEN** a sales manager is on the client list at 1280 × 720 px and scrolls to the end of the content
- **THEN** the header, the menu entries and "Sair" are still visible and "Sair" can be pressed without scrolling back

#### Scenario: Opening another page from the end of a long one

- **WHEN** the manager has scrolled to the end of the client list and opens a client profile
- **THEN** the profile is shown from its top

#### Scenario: Browser back

- **WHEN** the manager scrolled down the client list, opened a client, and pressed the browser back button
- **THEN** the list is shown at the position where the manager left it

#### Scenario: Keyboard focus below the header

- **WHEN** the manager goes back through the client list with Shift+Tab at 1280 × 720 px
- **THEN** each focused row shows below the header, never under it

#### Scenario: Phone width

- **WHEN** a signed-in screen is opened at 390 px width and scrolled
- **THEN** the header scrolls away, the bar with the menu select and "Sair" stays at the top, and nothing needs horizontal scrolling

#### Scenario: Keyboard focus below the bar on the phone

- **WHEN** the person goes back through the client cards with Shift+Tab at 390 px
- **THEN** each focused card shows below the bar, never under it

### Requirement: Paginated lists

Every list that may hold more items than one page SHALL be split into pages with the same pagination: "Anterior", the page numbers with the current one marked, and "Próxima". "Anterior" SHALL not be available on the first page nor "Próxima" on the last. With more than 7 pages it SHALL show the first and last pages, the pages next to the current one, and "…" for each run of two or more pages left out; a single page left out SHALL be shown instead of "…". Each page SHALL have its own address, so it can be reloaded, shared and reached with the browser back button. The pagination SHALL be a navigation named "Paginação", usable with the keyboard, with the current page announced as the current one, and SHALL take the person to the top of the list after a change, where screen readers also hear the page ("Página 2 de 5"). At 390 px it SHALL show "Anterior", "Página 2 de 5" and "Próxima", without horizontal scrolling. A search autocomplete that shows a few suggestions, such as the product search of the order screen, is not a list and does not page (approved by the PM for FRONT-04).

#### Scenario: Current page marked

- **WHEN** a list of 122 items in pages of 25 is on page 2
- **THEN** the pagination shows pages 1 to 5, page 2 is marked and announced as the current page, and "Anterior" and "Próxima" are available

#### Scenario: First and last pages

- **WHEN** the list is on page 1, and then on page 5
- **THEN** "Anterior" is not available on page 1 and "Próxima" is not available on page 5

#### Scenario: Many pages

- **WHEN** a list has 20 pages and is on page 10
- **THEN** the pagination shows 1, "…", 9, 10, 11, "…" and 20

#### Scenario: One page left out

- **WHEN** a list has 20 pages and is on page 4
- **THEN** the pagination shows 1, 2, 3, 4, 5, "…" and 20

#### Scenario: Keyboard

- **WHEN** the person reaches the pagination with Tab and presses Enter on page 3
- **THEN** page 3 is shown from the top of the list

#### Scenario: Phone width

- **WHEN** the list is shown at 390 px width on page 2 of 5
- **THEN** the pagination shows "Anterior", "Página 2 de 5" and "Próxima" and nothing needs horizontal scrolling
