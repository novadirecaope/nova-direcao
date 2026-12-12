export const ORDER_STATUSES = [
  "NOVO",
  "AGUARDANDO_ATENDIMENTO",
  "EM_NEGOCIACAO",
  "AGUARDANDO_PAGAMENTO",
  "VENDA_CONCLUIDA",
  "CANCELADO",
] as const;
export type OrderStatusKey = (typeof ORDER_STATUSES)[number];

export const STATUS_LABEL: Record<OrderStatusKey, string> = {
  NOVO: "Novo pedido",
  AGUARDANDO_ATENDIMENTO: "Aguardando atendimento",
  EM_NEGOCIACAO: "Em negociação",
  AGUARDANDO_PAGAMENTO: "Aguardando pagamento",
  VENDA_CONCLUIDA: "Venda concluída",
  CANCELADO: "Cancelado",
};

export const STATUS_TONE: Record<OrderStatusKey, "blue" | "amber" | "navy" | "gray" | "green" | "red"> = {
  NOVO: "blue",
  AGUARDANDO_ATENDIMENTO: "amber",
  EM_NEGOCIACAO: "navy",
  AGUARDANDO_PAGAMENTO: "amber",
  VENDA_CONCLUIDA: "green",
  CANCELADO: "gray",
};
