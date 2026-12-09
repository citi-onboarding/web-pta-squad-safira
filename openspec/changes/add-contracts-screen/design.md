## Context

See `proposal.md` for the motivation and `specs/contracts/spec.md` for the behavior. The back end on `develop` (merge `088715e`, after PR #62) publishes `GET /contratos` (the whole list, ordered by the nearest notice deadline, with `resumo` counting every status regardless of filters) and `POST /contratos` (strict body; 201 with the contract; 409 `CONTRATO_JA_CADASTRADO`; 422 `CLIENTE_NAO_ENCONTRADO` and `DOCUMENTO_NAO_ENCONTRADO`; 400 with `errors[].path` for an invalid body). Only GERENTE may use either.

The `dashboard` feature already read `GET /contratos` for its notices with its own schema. Features may not import each other (`AGENTS.md`), so, following ADR-003, the list moves to `src/shared/lib/contract-list.ts` (strict schema, `listContracts`, `contractListQueryOptions` under `["contracts", "list"]`), read by both. The client search the form needs lives in `customers`.

## Goals / Non-Goals

**Goals:**

- A list that never computes a status or a deadline: both come from the server.
- A form that previews the deadline with the same rule as the server (RN-11) but never sends it (RN-19).
- A form component IA-04 can open with what the agent read, without changing it.

**Non-Goals:**

- Opening the form from the triage, the `/contratos/novo` route, and the agent's excerpts (IA-04).
- Handled notices (E03), contract detail, and contract editing.

## Decisions

### Contract copied by hand

`features/contracts/types/contracts.ts` copies `ContractList`, `ContractListItem`, `ContractNoticeStatus`, `ContractSummary`, `CreateContract`, `ContractCreateProblem`, and the `errors` of `ContractProblem` from `openapi.json` of `backend-pta-squad-safira`, `develop` at `088715e`, with the commit in a comment. The response schemas are strict like the contract (`z.strictObject`), so a renamed field fails the contract tests instead of showing an empty cell. The list schemas live in `src/shared/lib/contract-list.ts`, shared with the dashboard; the feature keeps the detail, the body and the problems.

### The whole list, filtered and paged in the browser

`GET /contratos` has no pages, and the server already orders by the nearest deadline. The page asks once (`["contracts", "list"]`, no inputs) and filters by `situacao` and pages by 25 in the browser, keeping the server's order. The counts come from `resumo` of the same answer, so the filter and the list never disagree.

Alternative rejected: the server's `situacao` filter. Each filter change would ask again and show a loading state, for a list of a few dozen contracts that is already in the browser.

### Address

`/contratos?situacao=AVISAR&pagina=2`. Both parameters are optional; an unknown `situacao` reads as every contract and an invalid page as the first, with `parsePage`. A new filter goes back to page 1. A page past the last moves the address to the last page, as the other lists do.

### Contract status chips

`StatusChip` gains the four contract codes. Following `DESIGN.md` ("Status chip": text always visible, fill, outline, and icon; red only for errors), they use the blues only, because a deadline is a business state and not a failure of the portal:

| Code                     | Text                     | Look                                   |
| ------------------------ | ------------------------ | -------------------------------------- |
| `EM_DIA`                 | "Em dia"                 | Marinho outline, calendar with a check |
| `AVISAR`                 | "Avisar até {data}"      | Bruma fill, bell                       |
| `PRAZO_DE_AVISO_VENCIDO` | "Prazo de aviso vencido" | filled Marinho, warning triangle       |
| `VENCIDO`                | "Vencido"                | dashed outline, calendar with an X     |

The contracts feature builds the text (only `AVISAR` carries a date) and passes it as `label`, like the sync result. The table in `DESIGN.md` gains the contract family.

### Client portfolio and search in `src/shared`

The contract form searches clients like the client list. The portfolio load (`GET /clientes`, every page, with its consistency checks and limit, ADR-002), its schema, its query options (`["customers", "portfolio"]`, so both screens share one cache), and the search by name, code, or CNPJ move from `features/customers` to `src/shared/lib/client-portfolio.ts` and `src/shared/lib/client-search.ts`. The search becomes generic over `{ razaoSocial, codigoErp, cnpj }`. `customers` imports them; its behavior and tests stay the same. This is the move the task asks for.

Alternative rejected: the page passes the clients to the form as a property. IA-04 would have to load and search clients in its page too, and the form would depend on its caller for a field it owns.

### Form state and values

The form keeps text values while the manager types and converts them only to check and to send: dates `dd/mm/aaaa` ↔ `AAAA-MM-DD`, whole days, and reais to cents (`1.234,56`, `1234,56`, `1234`, with or without `R$`). Its initial values (`ContractReviewValues`) use the API's shapes (dates `AAAA-MM-DD`, cents, the chosen client as `{ id, codigoErp, razaoSocial }`), plus `arquivo`, `documentoId`, and optional `trechos` keyed by field, so IA-04 can pass what the agent read as it is.

The preview (`lib/notice-deadline-preview.ts`) subtracts calendar days from a calendar date in UTC, so no time zone moves it to another day.

### Saving and errors

`createContract` sends only filled optional fields; the body type has no `dataLimiteAviso`. A 409 or 422 is parsed with the problem schema and placed by `codigo`; a 400 whose `errors` name `fim` goes to the end date; everything else is a general failure. After 201 the form invalidates `["contracts"]` and goes to `/contratos`, where the list shows the server's deadline. "Descartar" goes to `/contratos` after the confirmation inside the form; nothing is sent.

### Interface texts

The task gives the title, the text, the columns, the status texts, the blocking texts, the legend, the filter format, the action, the empty message, the field names, the lead time sentence, and the preview texts. The rest follows the portal's other screens and is listed for the PM: "Carregando contratos…", "Não foi possível carregar os contratos. Tente de novo.", "Nenhum contrato nesta situação.", "Todas ({total})", the validation messages, the three code messages, the end date message of the 400, "Não foi possível salvar o contrato. Tente de novo.", the client search texts, "Descartar este contrato?", "O que foi conferido não será salvo.", and "Voltar à conferência".

### ADR-003 for API data shared by features

The code review found that moving `GET /clientes`, its schema, and its query options to `src/shared/lib` bends the rule that API responses are validated at a feature's endpoint boundary. Two features read the same data, and a feature cannot import another, so the move stays. [ADR-003](../../../docs/adr/ADR-003-api-data-shared-by-features.md) records when API data may live in `src/shared/lib` and which rules it keeps. The rest of the change is reversible and adds no dependency; the "only the server computes the deadline" rule is RN-19, already decided.

## Risks / Trade-offs

- [PR #33 adds "Clientes em risco" to the manager menu, and PR #35 changes `role-access.ts` and `StatusChip`] → The second to merge resolves the conflict; the entries do not overlap. The menu order with #33 becomes "Painel do comercial, Clientes em risco, Contratos e avisos, Clientes, Pedidos".
- [A list of hundreds of contracts] → Filtering and paging in the browser stays fast for the dozens DistriLux has; the server can page later without changing the page's behavior.
- [The form is not reachable from a route yet] → It is covered by component tests with example values; IA-04 opens it.

## Migration Plan

Frontend only. Rollback is a revert of the pull request.
