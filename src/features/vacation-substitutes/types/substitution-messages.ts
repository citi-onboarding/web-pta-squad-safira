export const SUBSTITUTIONS_TITLE = "Substituições";
export const SUBSTITUTIONS_TEXT =
  "Quem cobre a carteira de um vendedor durante as férias.";
export const SUBSTITUTIONS_CAPTION = "Substituições";
export const NAME_SUBSTITUTE = "Indicar substituto";
export const LOADING_SUBSTITUTIONS = "Carregando substituições…";
export const SUBSTITUTIONS_LOAD_FAILED =
  "Não foi possível carregar as substituições.";
export const NO_SUBSTITUTION = "Nenhuma substituição em vigor ou agendada.";
export const SITUATION_LABELS = {
  EM_VIGOR: "Em vigor",
  AGENDADA: "Agendada",
  SEM_EFEITO: "Sem efeito",
} as const;
export const NO_EFFECT_REASONS = {
  VENDEDOR_INATIVO: "Vendedor inativo",
  VENDEDOR_SEM_CODIGO: "Vendedor sem código",
  VENDEDOR_NAO_E_VENDEDOR: "Vendedor não é mais vendedor",
  SUBSTITUTO_INATIVO: "Substituto inativo",
  SUBSTITUTO_NAO_E_VENDEDOR: "Substituto não é mais vendedor",
} as const;

export const SALESPERSON_FIELD = "Vendedor";
export const SUBSTITUTE_FIELD = "Substituto";
export const START_FIELD = "Início";
export const END_FIELD = "Fim";
export const CHOOSE_SALESPERSON = "Escolha o vendedor";
export const CHOOSE_SUBSTITUTE = "Escolha o substituto";
export const LOADING_SALESPEOPLE = "Carregando vendedores…";
export const SALESPEOPLE_LOAD_FAILED =
  "Não foi possível carregar os vendedores.";
export const SUBSTITUTION_CREATED = "Substituto indicado.";
export const CREATE_FAILED =
  "Não foi possível indicar o substituto. Confira a lista e tente de novo.";

export const MISSING_SALESPERSON = "Escolha o vendedor.";
export const MISSING_SUBSTITUTE = "Escolha o substituto.";
export const MISSING_START = "Informe o início.";
export const MISSING_END = "Informe o fim.";
export const INVALID_SALESPERSON =
  "O vendedor ou o substituto não é um vendedor ativo com código no ERP. Escolha de novo.";
export const SAME_SALESPERSON = "O substituto precisa ser outra pessoa.";
export const START_IN_THE_PAST = "O início não pode ser antes de hoje.";
export const END_BEFORE_START = "O fim não pode ser antes do início.";
export const OVERLAPPING =
  "Este vendedor já tem uma substituição nesse período. Escolha outras datas ou encerre a outra.";

export const END = "Encerrar";
export const CONFIRM_END = "Confirmar encerramento";
export const CANCEL = "Cancelar";
export const ENDED = "Substituição encerrada.";
export const ALREADY_ENDED =
  "Essa substituição já tinha sido encerrada. A lista foi atualizada.";
export const END_FAILED = "Não foi possível encerrar. Tente de novo.";

export const endLabel = (vendedor: string, substituto: string) =>
  `Encerrar a substituição de ${vendedor} por ${substituto}`;
export const endQuestion = (vendedor: string, substituto: string) =>
  `Encerrar agora? ${substituto} deixa de ver os clientes de ${vendedor}.`;
