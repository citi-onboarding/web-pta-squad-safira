import { http, HttpResponse } from "msw";
import type { HttpHandler } from "msw";

// Answers every signed-in page asks for, so tests that do not care about them
// stay quiet. Tests that do care override them with `server.use`.
export const handlers: HttpHandler[] = [
  // GET /sync/status (BACK-03): nothing synchronized yet.
  http.get("*/sync/status", () =>
    HttpResponse.json({ ultimaSincronizacaoOk: null, ultimoResultado: null }),
  ),
  // GET /clientes (BACK-05): an empty portfolio.
  http.get("*/clientes", () =>
    HttpResponse.json({ itens: [], total: 0, pagina: 1, tamanhoPagina: 60 }),
  ),
];
