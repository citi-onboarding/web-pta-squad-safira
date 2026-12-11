## Why

Salespeople and the sales manager receive orders and contracts as PDFs and type them into the portal by hand. The triage API (IA-02, S3T03) already reads a document, classifies it, identifies the client and records each step, and IA-03 (S3T10) published the order draft it proposes. `/triagem` is still a placeholder, so nobody can use it. Without this screen there is no way to review what the agent read, and nothing can be confirmed without review (RN-10, RN-19). This is S3T11 (FRONT-08), due 10/12, and it blocks IA-04, E06, E08, and the acceptance test (QA-01).

## What Changes

- **Upload page.** `/triagem` replaces the placeholder with "Triagem de documentos", the prototype text, and an area to drop or choose a PDF.
  - The text under the area states the limits of ADR 0004: "PDF com texto ou só imagem (digitalizado). Até 5 MB e 3 páginas.".
  - Before sending, the portal refuses a file that is not a PDF or that is larger than 5 MB. The server decides everything else, including the page count.
  - From a client profile (`/triagem?cliente=<id>`) the upload sends that `clienteId`.
  - While the agent works, the page announces "O agente está lendo o documento e consultando o portal…".
- **Result page.** `/triagem/:id` shows the result and can be reopened by its address.
  - The document is on the left, shown from a `blob:` copy of `GET /triagem/:id/arquivo`, with "Abrir o PDF". The result is on the right. At 390 px the two are stacked.
  - The result shows the classification and its reason, the agent's steps, the client, the model's observations, and the registry alerts.
  - It also shows the unread state, "Descartar" with an on-screen confirmation, and the reading-only views of a discarded or confirmed document.
- **Client.** The client comes identified by CNPJ, indicated at upload, or chosen among the name candidates or through "Buscar outro cliente…". A choice calls `PUT /triagem/:id/cliente`.
- **Order (tipo PEDIDO).** The items read (IA-03) are shown for review, each with its status chip:
  - the product is chosen for an unmatched item, or the item is removed;
  - the quantity is typed for a unit mismatch, never prefilled, with the roll conversion text;
  - a sum is confirmed for a merged item.

  "Confirmar e montar o pedido" opens the draft with `POST /pedidos { clienteId, documentoId }`, copies the reviewed items with `PUT /pedidos/:id/itens`, and opens `/pedidos/:id/editar` with "Itens conferidos. Revise o pedido e envie.". The button is disabled, with the reason beside it, until the client is chosen, active and in the user's portfolio, and no item is pending.

- **Contract and other documents.** The contract proposal shows the client, and the salesperson's note that the sales manager registers contracts. The "Conferir o cadastro" button stays hidden until IA-04. Other documents read "Este documento não é pedido nem contrato.".
- **Shared code.**
  - The API client accepts `FormData` bodies and downloads files as `Blob`.
  - The product catalog and the product search move from `features/orders` to `src/shared/lib`, under ADR-003.
  - The client portfolio and search are already shared (ADR-003, FRONT-09).
- **Access.** `/triagem/:id` opens for VENDEDOR and GERENTE, like `/triagem`. FINANCEIRO and ADMINISTRADOR still see "Você não tem acesso a esta página".
- **Order screen notice.** The order screen shows the notice it is opened with from the triage.
- **Test API.** The default MSW handlers answer every `/triagem` route.

## Capabilities

### New Capabilities

- `triage`: document upload, triage result, client choice, review of the order items read, confirmation into an order, and discard.

### Modified Capabilities

- `customers`: the "Document triage from the profile" requirement no longer says that the triage page shows only its title.

Access to `/triagem/:id` is declared in the `triage` spec, because the `auth` spec has every page declare its own roles ("Access denied").

## Impact

- **Business.**
  - The salesperson no longer types a PDF order line by line.
  - The portal never applies a discount, a payment condition or an instruction written in a document (RN-10). It only shows them, for reading.
  - The order built from a document follows the credit and submission rules of every order (US-005 to US-007).
- **Security.**
  - The PDF is fetched with the session and shown from a local `blob:` URL, which is released when the page closes.
  - Document text is shown as plain text, never as HTML or as an instruction.
  - Permissions stay with the server (RN-08). The page only reflects `naCarteira` and the client status.
- **API contract.**
  - The change reads `POST /triagem`, `GET /triagem/:id`, `GET /triagem/:id/arquivo`, `PUT /triagem/:id/cliente`, and `POST /triagem/:id/descartar` from backend develop **9209252** (IA-02 #58 and #61, IA-03 contract #66).
  - It also calls `POST /pedidos` with `documentoId`, `PUT /pedidos/:id/itens`, and `GET /produtos`.
  - The `pedido` of a triage comes from the IA-03 contract. Until its implementation is on develop, the tests and the e2e use MSW.
- **Code.**
  - New feature `src/features/triage`.
  - Changed: `src/shared/lib/api/create-client.ts`, the product catalog and search moved to `src/shared/lib`, `src/app/router.tsx`, `role-access.ts`, the two triage routes, `edit-order-page.tsx`, and the default MSW handlers.

### Out of scope

- The PDF and ERP prices side by side (E08).
- The summary and forwarding of OTHER documents (E06).
- The contract form behind "Conferir o cadastro" (IA-04).
- Changing quantities of items already checked: that is done on the order screen.
