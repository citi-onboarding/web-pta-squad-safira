## Context

See `proposal.md` for the motivation and `specs/triage/spec.md` for the behavior.

The back end on `develop` (merge `9209252`) publishes the triage of IA-02 (#58 contract, #61 implementation) and the order draft contract of IA-03 (#66):

| Route                         | What it does                                                                                                                               | Errors                                                                                                                                                         |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /triagem`               | Multipart `arquivo` and an optional `clienteId`; 201 `TriageResult`. An unreadable file or one above a limit is still recorded, as `ERRO`. | 400, 422 `CLIENTE_NAO_ENCONTRADO`, 503 `IA_INDISPONIVEL`                                                                                                       |
| `GET /triagem/:id`            | 200 `TriageResult`                                                                                                                         | 404 `TRIAGEM_NAO_ENCONTRADA`                                                                                                                                   |
| `GET /triagem/:id/arquivo`    | The PDF                                                                                                                                    | 404 `TRIAGEM_NAO_ENCONTRADA` or `ARQUIVO_NAO_GUARDADO`                                                                                                         |
| `PUT /triagem/:id/cliente`    | `{ clienteId }`; 200 `TriageResult`                                                                                                        | 409 `DOCUMENTO_JA_CONFIRMADO`, `DOCUMENTO_JA_DESCARTADO`, `DOCUMENTO_EM_ERRO`; 422 `CLIENTE_NAO_ENCONTRADO`                                                    |
| `POST /triagem/:id/descartar` | 200 `TriageResult`                                                                                                                         | 409 `DOCUMENTO_JA_CONFIRMADO`, `DOCUMENTO_JA_DESCARTADO`                                                                                                       |
| `POST /pedidos`               | `{ clienteId, documentoId }`; always a new empty draft (201), and the document becomes `CONFIRMADO`                                        | 404, 409 `DOCUMENTO_JA_CONFIRMADO`, 422 `CLIENTE_BLOQUEADO`, `CLIENTE_INATIVO`, `DOCUMENTO_NAO_ENCONTRADO`, `DOCUMENTO_INVALIDO`, `DOCUMENTO_DE_OUTRO_CLIENTE` |
| `PUT /pedidos/:id/itens`      | Sets the items                                                                                                                             |                                                                                                                                                                |

`TriageResult` has three shapes by `situacao`:

- `AGUARDANDO_CONFIRMACAO` or `CONFIRMADO`, with `tipo` and `motivo`;
- `DESCARTADO`, with or without them;
- `ERRO`, with both null.

`pedido` (IA-03) is null unless the document is `PEDIDO` and readable. IA-03 has published only its contract; until its implementation is on `develop` the real server returns `pedido: null`. `contrato` is always null until IA-04. Every `detalhe` the server writes (steps and alerts) is in Brazilian Portuguese (IA-03 spec, "Stable review result"). The `detalhe` of an observation is the model's reading of the document.

The client portfolio and search are already in `src/shared/lib` (ADR-003, FRONT-09). The product catalog and search are still in `features/orders`.

## Goals / Non-Goals

**Goals:**

- Nothing is confirmed without a person's review: no quantity is presumed, and the button stays disabled with its reason until every item is resolved (US-019, RN-10).
- Document text is never treated as an instruction or as HTML (RN-10).
- The result can be reopened by its address and shows every state the server can return.

**Non-Goals:**

- The PDF and ERP prices side by side (E08).
- The summary and forwarding of `OUTRO` (E06).
- The contract form behind "Conferir o cadastro" (IA-04).
- Editing quantities of items already checked: that is done on the order screen.

## Decisions

### Contract copied by hand

`features/triage/types/triage.ts` copies `TriageResult`, `TriageOrder`, the multipart body, and the problems from `openapi.json` of `backend-pta-squad-safira`, `develop` at `9209252`, with the commit in a comment.

- The three shapes are a `z.union` of strict objects (`additionalProperties: false` in the contract). A renamed field fails the contract tests instead of showing an empty section.
- `passos[].acao` stays a plain string, as in the contract.

The order routes are read with the triage's own minimal schemas: `{ id }` from `POST /pedidos` and `PUT /pedidos/:id/itens`. ADR-003 moves data to `src/shared` when more than one feature reads it. Here the triage reads only the order id, as `customers` keeps its own schema for the client's orders.

### API client: `FormData` and files

`src/shared/lib/api/create-client.ts` changes in two ways:

- **`FormData` body.** It is sent as it is, without `JSON.stringify` and without `Content-Type`, which the browser fills with the boundary.
- **New `download(path, { signal, timeoutMs })`.** It answers a `Blob`, sends the session like `request`, and turns a failure into the same `ApiError` with the parsed problem.

`timeoutMs` per call already exists. The upload passes 90,000 ms, because the triage may take 60 s. The one hand-made `ApiClient` in a test (`submit-order.test.ts`) gains a `download` stub.

Alternative rejected: an `<iframe>` pointing at `GET /triagem/:id/arquivo`. The API's `helmet()` forbids framing from another origin, and the cookie would not go with it.

### The document beside the result

The file is a query with its own key, so that reading the result again never downloads the PDF again (`["triage-file", id]`, `gcTime: 0`, no retry on 404). The page turns the `Blob` into a `blob:` URL with `URL.createObjectURL` in an effect and revokes it in the effect's cleanup, so leaving the page or reading another file releases it. "Abrir o PDF" is a link to the same `blob:` URL, opened in a new tab.

### Queries and mutations

| Data                               | How                                                               |
| ---------------------------------- | ----------------------------------------------------------------- |
| The result                         | `["triage", id]`                                                  |
| Upload                             | Puts the answer in that key and opens `/triagem/<id>`             |
| Choosing the client and discarding | Replace the key with the server's answer                          |
| A 409 on choosing or discarding    | Invalidates the key, so the page shows the state another tab left |
| Confirming                         | Invalidates the key after the draft opens                         |

### Review state in the page

The review is local to the result. Per item `posicao` it keeps one of:

- a chosen product and typed quantity (no match);
- a typed quantity (unit mismatch);
- the confirmed sum (merged);
- removed.

`CONFERIDO` items need nothing. Pending items are counted from that state. A new client choice recalculates `pedido` on the server but keeps the same lines and positions, so the review state is kept across choices.

The reviews are kept by the item's PDF lines (`trechos`), not by its position, so a result rebuilt after a new client choice never moves a choice to another line. The body of `PUT /pedidos/:id/itens` takes each kept item's product and quantity (the server's for `CONFERIDO` and `CONFIRMAR_SOMA`, the typed one otherwise) and adds together items of the same product. The draft opens before the items are sent, and opening it confirms the document. So the button also stays disabled when one product adds up to more than 9999 or there are more than 50 products, which the server would refuse after the document is already confirmed (code review).

### Product catalog and search in `src/shared`

Following ADR-003 (API data read by more than one feature), the catalog moves from `features/orders` to `src/shared/lib/product-catalog.ts`:

- `GET /produtos`, every page, with the limit and the consistency check;
- the schema;
- the query options under `["orders", "products"]`, so both screens share one load.

The search moves to `src/shared/lib/product-search.ts`. `features/orders` imports them, and its behavior and tests stay the same. The order editor's `ProductSearch` component stays in `orders`, because it adds lines with a quantity. The triage has a smaller field that only chooses a product.

### Who may confirm

The triage feature does not import `auth`. The routes in `src/app` read the session and pass the role to the result. That role only decides the contract texts. The confirmation rule uses the server's `cliente.status` and `cliente.naCarteira`, and the server checks everything again.

### Notice on the order screen

The triage opens `/pedidos/<id>/editar` with `state: { aviso }`. `src/app/routes/edit-order-page.tsx` reads that state with a Zod schema, since history state is external data, and shows a `Banner` above `OrderEditor`. The `orders` feature does not change.

### Upload with an explicit button

Choosing or dropping a file shows its name and "Enviar documento". Nothing is sent on choice alone, so a wrong file can be replaced before the agent spends a reading on it.

### Texts the task does not give

Proposed to the PM in the questions below and used until she answers:

- the upload refusals;
- the 503 and 422 of the upload;
- the identification texts for `INDICADO`, a person's choice, `NAO_IDENTIFICADO`, and a CNPJ that did not identify;
- "Escolhido na triagem";
- the finished states;
- the result loading, error, and not-found texts;
- the discard question;
- the quantity message;
- "O agente não leu os itens deste documento.";
- "Item removido.".

The steps and the alerts use the server's Portuguese `detalhe`, with an icon by `categoria` for alerts.

### "Montar pedido manualmente"

It goes to `/pedidos/novo?cliente=<id>`, which opens the user's draft for the client, when the triage has a client. It goes to `/clientes` when it does not. The ERROR result keeps the client of the upload when there is one.

### Above 5 MB the page refuses before sending

The task asks the front to check the type and the size before sending. The page refuses files above 5,242,880 bytes or not of type `application/pdf` (or ending in `.pdf` when the browser gives no type). The server's `ARQUIVO_NAO_GUARDADO` therefore only shows for files the server could not store for other reasons, such as content that is not a PDF. This is question 1 to the PM.

### No ADR

The new shared code follows ADR-003. The API client change is additive, keeps every current call, and is reversible.

## Questions to the PM

1. **Above 5 MB:** the front refuses before sending, so the server does not record the attempt. Should the front send it anyway, so the server records it as `ERRO`?
2. **Discarded or confirmed triage opened by its address:** the result for reading only, with "Este documento foi descartado." or "Este documento já virou um pedido." and the link to the orders.
3. **Upload errors:** 503 `IA_INDISPONIVEL` and 422 `CLIENTE_NAO_ENCONTRADO`, with the texts in the spec.
4. **Observations without a text in the task:** they show the model's text, for reading only.
5. **"O arquivo não foi guardado porque passou de 5 MB.":** the server also answers `ARQUIVO_NAO_GUARDADO` for content that is not a PDF. Since the portal refuses files above 5 MB before sending, that reason will rarely be the true one. Should the text be "O arquivo não foi guardado." instead? The task's text is kept until the PM answers (code review).

## Files compared with the task

| Task                                                                                 | This change                                                                                                                                                                                                       |
| ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `app/router.tsx`, `app/routes/triage-page.tsx`, `app/routes/triage-result-page.tsx`  | As in the task. `app/routes/edit-order-page.tsx` also changes, for the notice.                                                                                                                                    |
| `features/auth/types/role-access.ts`                                                 | `/triagem/:id` for VENDEDOR and GERENTE                                                                                                                                                                           |
| `shared/lib/api/create-client.ts`                                                    | `FormData` and `download`. `timeoutMs` per call already existed.                                                                                                                                                  |
| `shared/` buscas de cliente e de produto                                             | The client search was already shared. The product catalog and search move to `shared/lib/product-catalog.ts` and `shared/lib/product-search.ts`.                                                                  |
| `shared/testing/msw/handlers.ts`                                                     | Defaults for every `/triagem` route                                                                                                                                                                               |
| `features/triage/api`, `components`, `queries/triage-query.ts`, `types`, `__tests__` | As in the task. Components: `upload-area`, `result-header`, `agent-steps`, `client-picker`, `order-draft-items`, `notes`, plus `document-preview`, `triage-result`, `confirm-order`, and `discard-triage-action`. |
| `e2e/triage.spec.ts`                                                                 | As in the task                                                                                                                                                                                                    |
| `openspec/changes/add-triage-screen/`                                                | As in the task, with a `customers` delta for the profile's triage requirement                                                                                                                                     |

## Risks / Trade-offs

- **The order part was built against a contract only.** The order part is tested against the IA-03 contract through MSW. When the implementation lands, a difference shows as a contract test failure, not a wrong screen.
- **PR #33 (churn risk) also changes `role-access.ts`, `router.tsx`, and `handlers.ts`.** The second to merge keeps both changes; the entries do not overlap.
- **The PDF is held in memory while the page is open.** The 5 MB limit keeps it small, and the `blob:` URL is released on leaving.
