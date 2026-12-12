export const EVENT_TYPES = [
  "session_start",
  "page_view",
  "product_view",
  "product_click",
  "search",
  "category_click",
  "category_view",
  "whatsapp_click",
  "add_to_cart",
  "remove_from_cart",
  "update_quantity",
  "checkout_start",
  "order_sent",
] as const;
export type EventType = (typeof EVENT_TYPES)[number];

export const EVENT_LABEL: Record<EventType, string> = {
  session_start: "Entrada no site",
  page_view: "Visualização de página",
  product_view: "Visualização de produto",
  product_click: "Clique em produto",
  search: "Pesquisa realizada",
  category_click: "Clique em categoria",
  category_view: "Visualização de categoria",
  whatsapp_click: "Clique no WhatsApp",
  add_to_cart: "Adição ao carrinho",
  remove_from_cart: "Remoção do carrinho",
  update_quantity: "Alteração de quantidade",
  checkout_start: "Início da finalização",
  order_sent: "Pedido enviado ao WhatsApp",
};

/**
 * Chave de deduplicação calculada NO SERVIDOR a partir do conteúdo do evento,
 * para que reenvios, recarregamentos e cliques repetidos não inflem as métricas.
 */
export function dedupeKey(
  sessionId: string,
  e: { id: string; type: EventType; path: string; ts: number; productId?: string; categoryId?: string; searchTerm?: string; metadata?: Record<string, unknown> },
) {
  const bucket10s = Math.floor(e.ts / 10_000);
  const src = String(e.metadata?.source ?? "");
  const list = String(e.metadata?.list ?? "");
  switch (e.type) {
    case "session_start": return `ss:${sessionId}`;
    case "page_view": return `pv:${sessionId}:${e.path}:${bucket10s}`;
    case "product_view": return `prv:${sessionId}:${e.productId}`;
    case "product_click": return `pc:${sessionId}:${e.productId}:${list}`;
    case "search": return `s:${sessionId}:${(e.searchTerm ?? "").toLowerCase().trim()}`;
    case "category_click": return `cc:${sessionId}:${e.categoryId}`;
    case "category_view": return `cv:${sessionId}:${e.categoryId}`;
    case "whatsapp_click": return `wa:${sessionId}:${src}:${bucket10s}`;
    case "checkout_start": return `cs:${sessionId}:${Math.floor(e.ts / 1_800_000)}`;
    case "order_sent": return `os:${sessionId}:${e.id}`;
    default: return `${e.type}:${sessionId}:${e.id}`; // ações de carrinho: uma por ação
  }
}

export const BOT_UA = /bot|crawl|spider|slurp|facebookexternalhit|whatsapp|preview|headless|lighthouse|pingdom|uptime|monitor/i;
