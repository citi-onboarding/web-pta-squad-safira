import { http, HttpResponse } from "msw";
import type { HttpHandler } from "msw";

// Answers every signed-in page asks for, so tests that do not care about them
// stay quiet. Tests that do care override them with `server.use`.
function notFound() {
  return HttpResponse.json(
    { title: "Not Found", status: 404, detail: "Not found." },
    { status: 404 },
  );
}

export const handlers: HttpHandler[] = [
  // GET /sync/status (BACK-03): nothing synchronized yet.
  http.get("*/sync/status", () =>
    HttpResponse.json({ ultimaSincronizacaoOk: null, ultimoResultado: null }),
  ),
  // GET /sync/registros (BACK-04): no cycle recorded yet.
  http.get("*/sync/registros", () =>
    HttpResponse.json({ itens: [], total: 0, pagina: 1, tamanhoPagina: 20 }),
  ),
  // GET /users (BACK-01) and GET /users/vendedores-erp (BACK-14, PR #57):
  // no user and no ERP salesperson, until a test gives the ones it needs.
  http.get("*/users", () => HttpResponse.json([])),
  http.get("*/users/vendedores-erp", () => HttpResponse.json([])),
  // GET /clientes (BACK-05): an empty portfolio.
  http.get("*/clientes", () =>
    HttpResponse.json({ itens: [], total: 0, pagina: 1, tamanhoPagina: 60 }),
  ),
  // GET /produtos (BACK-06): no active product found.
  http.get("*/produtos", () =>
    HttpResponse.json({ itens: [], total: 0, pagina: 1, tamanhoPagina: 20 }),
  ),
  // GET /pedidos (BACK-10): no order yet.
  http.get("*/pedidos", () =>
    HttpResponse.json({ itens: [], total: 0, pagina: 1, tamanhoPagina: 25 }),
  ),
  http.get("*/pedidos/vendedores", () => HttpResponse.json([])),
  // POST /pedidos, GET /pedidos/:id, PUT /pedidos/:id/itens (BACK-06): not
  // found, until a test gives the order it needs.
  http.post("*/pedidos", () => notFound()),
  http.get("*/pedidos/:id", () => notFound()),
  http.put("*/pedidos/:id/itens", () => notFound()),
  // POST /pedidos/:id/enviar (BACK-08): not found, until a test gives the
  // answer it needs.
  http.post("*/pedidos/:id/enviar", () => notFound()),
];
