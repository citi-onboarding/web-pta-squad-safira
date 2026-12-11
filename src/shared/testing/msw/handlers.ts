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
  // GET /clientes-em-risco (S3T05): no calculation yet.
  http.get("*/clientes-em-risco", () =>
    HttpResponse.json({
      calculadoEm: null,
      segmentos: [],
      vendedores: [],
      itens: [],
    }),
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
  // GET /painel/semana, /painel/clientes-em-atraso (BACK-09, S3T02) and
  // GET /contratos (S3T01): a week without sales, no overdue client, no
  // contract.
  http.get("*/painel/semana", () =>
    HttpResponse.json({
      semana: { inicio: "2026-12-07", fim: "2026-12-13" },
      vendasCentavos: 0,
      semanaAnterior: {
        inicio: "2026-11-30",
        fim: "2026-12-06",
        vendasCentavos: 0,
      },
      variacaoPercentual: null,
      porVendedor: [],
      porUf: [],
      clientesEmAtraso: { quantidade: 0, vencidoCentavos: 0 },
      clientesEmRisco: { alto: 0, medio: 0, calculadoEm: null },
      ultimaSincronizacao: { titulosEm: null },
    }),
  ),
  http.get("*/painel/clientes-em-atraso", () =>
    HttpResponse.json({ itens: [] }),
  ),
  http.get("*/contratos", () =>
    HttpResponse.json({
      contratos: [],
      resumo: { emDia: 0, avisar: 0, prazoDeAvisoVencido: 0, vencido: 0 },
    }),
  ),
  // GET /avisos (E03): no notice, until a test lists some.
  http.get("*/avisos", () => HttpResponse.json({ contratos: [], pedidos: [] })),
  // POST /contratos/:id/aviso-tratado (E03): tests that mark a notice answer it.
  http.post("*/contratos/:id/aviso-tratado", () => notFound()),
  // POST /contratos (S3T01): tests that save a contract answer it themselves.
  http.post("*/contratos", () => notFound()),
  // The triage routes (IA-02, IA-03): tests that use them answer them.
  http.post("*/triagem", () => notFound()),
  http.get("*/triagem/:id", () => notFound()),
  http.get("*/triagem/:id/arquivo", () => notFound()),
  http.put("*/triagem/:id/cliente", () => notFound()),
  http.post("*/triagem/:id/descartar", () => notFound()),
];
