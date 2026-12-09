## ADDED Requirements

### Requirement: ERP synchronization log page

The portal SHALL offer the ADMINISTRADOR a "Sincronização com o ERP" page at `/sync` with the title "Sincronização com o ERP" and the text "Roda pelo menos a cada hora e busca só o que mudou. A chave do ERP fica só no servidor.". The page SHALL list the synchronization cycles in the order the server returns them, in a table with the columns Início, Tipo, Resultado, and Detalhe. Início SHALL show the cycle's start as `dd/mm/aaaa hh:mm` in Recife time. Tipo, Resultado, and Detalhe SHALL show the texts the server returns, unchanged. Every other role SHALL see "Você não tem acesso a esta página" at `/sync`.

#### Scenario: Administrator sees the cycles

- **WHEN** an ADMINISTRADOR opens `/sync` and the server returns cycles of clients, products, and receivables
- **THEN** the page shows the title, the text, and one row per cycle with its start in Recife time and the server's type, result, and detail texts

#### Scenario: Start time in Recife

- **WHEN** a cycle started at `2026-12-08T13:05:00Z`
- **THEN** its Início shows `08/12/2026 10:05`

#### Scenario: Another role opens the page

- **WHEN** a signed-in VENDEDOR, GERENTE, or FINANCEIRO opens `/sync`
- **THEN** the portal shows "Você não tem acesso a esta página" and does not ask the server for the cycles

### Requirement: Result chip by result code

The Resultado of each cycle SHALL show the server's result text in a status chip whose look depends only on the result code: `SUCESSO` neutral or positive, `PARCIAL` attention, `FALHA` error, and `EM_ANDAMENTO` informative. The text SHALL never decide the look, and red SHALL be used only for `FALHA`. A result code the portal does not know SHALL show the server's text in the informative chip, and the rest of the page SHALL keep working. A long result text SHALL wrap inside the chip instead of overflowing the row or the card.

#### Scenario: Each result in its chip

- **WHEN** the page lists cycles with the results `SUCESSO`, `PARCIAL`, `FALHA`, and `EM_ANDAMENTO`
- **THEN** each result text shows in the chip of its code: positive, attention, error, and informative

#### Scenario: Text that does not match the code

- **WHEN** a cycle has the result `SUCESSO` with a text that mentions a failure
- **THEN** its chip keeps the positive look

#### Scenario: Result code the portal does not know

- **WHEN** the server returns a cycle with a result code other than the four known ones
- **THEN** the page lists every cycle, and that cycle shows the server's text in the informative chip

### Requirement: Synchronization log pages

The page SHALL show the server's pages of cycles, of the size the server returns (20), with the portal's pagination. The page number SHALL live in the address (`/sync?pagina=2`), so reloading or going back keeps it. An address with an invalid page SHALL show the first page. A page number above 10000 SHALL be read as page 10000 before the portal asks the server, so it then moves to the last page like any page past the last one. A page past the last one SHALL show the last page. After the administrator changes the page, the focus SHALL go to the top of the new page, where screen readers hear "Página X de Y.".

#### Scenario: Next page

- **WHEN** the server reports 45 cycles and the administrator follows "Próxima"
- **THEN** the address becomes `/sync?pagina=2` and the page shows the second page of cycles

#### Scenario: Page past the last one

- **WHEN** the administrator opens `/sync?pagina=9` and the server reports 45 cycles
- **THEN** the page moves to `/sync?pagina=3`

#### Scenario: Huge page number

- **WHEN** the administrator opens `/sync?pagina=99999999999999999999` and the server reports 45 cycles
- **THEN** the portal asks the server for page 10000 and the page moves to `/sync?pagina=3`

#### Scenario: Focus after a page change

- **WHEN** the server reports 45 cycles and the administrator follows "Próxima" on the second page
- **THEN** the focus goes to the top of the third page, which reads "Página 3 de 3."

### Requirement: Synchronization log states

While the cycles load, the page SHALL show "Carregando sincronizações…". When they cannot load, it SHALL show "Não foi possível carregar as sincronizações. Tente de novo." with "Tentar de novo", which asks the server again. When there is no cycle, it SHALL show "Nenhuma sincronização registrada ainda."; an empty page past the last one, still on the screen while the right page loads, SHALL show the loading state instead. On a 390 px screen each cycle SHALL show as a card with the same four labels and values, without horizontal scrolling.

#### Scenario: Loading

- **WHEN** the cycles are still loading
- **THEN** the page shows "Carregando sincronizações…"

#### Scenario: Error and retry

- **WHEN** the server fails to list the cycles and the administrator selects "Tentar de novo" after it recovers
- **THEN** the page shows the error message first and then the cycles

#### Scenario: No cycle yet

- **WHEN** the server returns no cycle
- **THEN** the page shows "Nenhuma sincronização registrada ainda."

#### Scenario: Moving from a page past the last one

- **WHEN** the administrator opens `/sync?pagina=9`, the server reports 45 cycles, and the third page is still loading
- **THEN** the page shows "Carregando sincronizações…" and never "Nenhuma sincronização registrada ainda."

#### Scenario: Phone

- **WHEN** the page is shown at 390 px
- **THEN** each cycle is a card with Início, Tipo, Resultado, and Detalhe, and the page does not scroll sideways
