import type { ChipStatus } from "@/shared/components/ui/status-chip";

// The text of each status chip. Kept apart from the chip so places that
// cannot hold a chip, such as the options of a select, name a status the
// same way, from one place.
export const STATUS_LABELS: Record<ChipStatus, string> = {
  ATIVO: "Ativo",
  BLOQUEADO: "Bloqueado",
  INATIVO: "Inativo",
  RASCUNHO: "Rascunho",
  ENVIANDO: "Enviando",
  ENVIADO_AO_ERP: "Enviado ao ERP",
  ERRO_DE_ENVIO: "Erro de envio",
  BLOQUEADO_POR_CREDITO: "Bloqueado por crédito",
  AGUARDANDO_FINANCEIRO: "Aguardando financeiro",
  APROVADO: "Aprovado",
  RECUSADO: "Recusado",
};
