import { z } from "zod";

// Copied from openapi.json of backend-pta-squad-safira: WeeklySummary (develop
// 5d2aaef), OverdueClientList (PR #60, 0dbd4e0) and the overdue receivables
// of CustomerProfile. The contracts (GET /contratos) are read through
// src/shared/lib/contract-list.ts (ADR-003).

const weekRangeSchema = z.object({
  inicio: z.iso.date(),
  fim: z.iso.date(),
});

export const weeklySummarySchema = z.object({
  semana: weekRangeSchema,
  vendasCentavos: z.int(),
  semanaAnterior: weekRangeSchema.extend({ vendasCentavos: z.int() }),
  variacaoPercentual: z.number().nullable(),
  porVendedor: z.array(
    z.object({
      codigoVendedor: z.string(),
      vendedorNome: z.string().nullable(),
      vendasCentavos: z.int(),
    }),
  ),
  porUf: z.array(z.object({ uf: z.string(), vendasCentavos: z.int() })),
  clientesEmAtraso: z.object({
    quantidade: z.int(),
    vencidoCentavos: z.int(),
  }),
  clientesEmRisco: z.object({
    alto: z.int(),
    medio: z.int(),
    calculadoEm: z.iso.datetime({ offset: true }).nullable(),
  }),
  ultimaSincronizacao: z.object({
    titulosEm: z.iso.datetime({ offset: true }).nullable(),
  }),
});

const clientRefSchema = z.object({
  id: z.uuid(),
  codigoErp: z.string(),
  razaoSocial: z.string(),
});

export const overdueClientSchema = z.object({
  cliente: clientRefSchema,
  codigoVendedor: z.string(),
  vendedorNome: z.string().nullable(),
  vencidoCentavos: z.int(),
  maiorAtrasoDias: z.int(),
});

export const overdueClientListSchema = z.object({
  itens: z.array(overdueClientSchema),
});

export const overdueReceivableSchema = z.object({
  numero: z.string(),
  parcela: z.int(),
  valorCentavos: z.int(),
  vencimento: z.iso.date(),
  diasEmAtraso: z.int(),
});

export const overdueReceivablesSchema = z.object({
  titulosVencidos: z.array(overdueReceivableSchema),
});

export type DashboardTab = "semana" | "atraso";

export type DashboardAddress = {
  data?: string;
  aba: DashboardTab;
  vendedor?: string;
  pagina: number;
};

export type WeeklySummary = z.infer<typeof weeklySummarySchema>;
export type SalespersonSales = WeeklySummary["porVendedor"][number];
export type OverdueClient = z.infer<typeof overdueClientSchema>;
export type OverdueClientList = z.infer<typeof overdueClientListSchema>;
export type OverdueReceivable = z.infer<typeof overdueReceivableSchema>;
