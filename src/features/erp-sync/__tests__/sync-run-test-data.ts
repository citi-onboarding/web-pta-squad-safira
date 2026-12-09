import type { SyncRun, SyncRunPage } from "../types/sync-runs";

// Shapes of `SyncRun` and `SyncRunPage` in openapi.json of
// backend-pta-squad-safira (develop, commit 5d2aaef). The texts are the
// server's own examples.
export function syncRun(overrides: Partial<SyncRun> = {}): SyncRun {
  return {
    // 10:05 in Recife.
    iniciouEm: "2026-12-08T13:05:00.000Z",
    tipo: "Incremental · clientes, produtos, títulos",
    resultado: "SUCESSO",
    resultadoTexto: "Concluída",
    detalhe: "8 lidos · 2 alterados",
    ...overrides,
  };
}

export function syncRunPage(
  itens: SyncRun[] = [syncRun()],
  total = itens.length,
  pagina = 1,
): SyncRunPage {
  return { itens, total, pagina, tamanhoPagina: 20 };
}

// One cycle of each result, newest first, as the server lists them.
export const runsOfEachResult: SyncRun[] = [
  syncRun({
    iniciouEm: "2026-12-08T14:00:00.000Z",
    tipo: "Incremental · clientes",
    resultado: "EM_ANDAMENTO",
    resultadoTexto: "Em andamento",
    detalhe: "Lendo clientes",
  }),
  syncRun({
    iniciouEm: "2026-12-08T13:05:00.000Z",
    tipo: "Incremental · produtos",
    resultado: "SUCESSO",
    resultadoTexto: "Concluída",
    detalhe: "8 lidos · 2 alterados",
  }),
  syncRun({
    iniciouEm: "2026-12-08T12:05:00.000Z",
    tipo: "Incremental · títulos",
    resultado: "PARCIAL",
    resultadoTexto: "Limite de uso atingido (429) · aguardou 60 s e continuou",
    detalhe: "40 lidos · 1 alterado",
  }),
  syncRun({
    iniciouEm: "2026-12-08T11:05:00.000Z",
    tipo: "Incremental · clientes, produtos, títulos",
    resultado: "FALHA",
    resultadoTexto: "ERP fora do ar",
    detalhe: "Nova tentativa às 09:05",
  }),
];
