"use client";

/**
 * Ponto único de rastreamento no navegador.
 * O componente <Tracker> registra a implementação (window.__ndTrack), que respeita o
 * consentimento: sem "análise" nada é enviado ao servidor; sem "marketing" nada vai ao dataLayer.
 */
export type TrackPayload = {
  productId?: string;
  categoryId?: string;
  searchTerm?: string;
  valueCents?: number;
  metadata?: Record<string, unknown>;
};

declare global {
  interface Window {
    dataLayer?: unknown[];
    __ndTrack?: (type: string, payload: TrackPayload) => void;
    __ndPending?: { type: string; payload: TrackPayload; ts: number }[];
  }
}

export function track(type: string, payload: TrackPayload = {}) {
  if (typeof window === "undefined") return;
  // Componentes da página podem montar antes do <Tracker>: guarda e entrega depois
  if (window.__ndTrack) window.__ndTrack(type, payload);
  else (window.__ndPending ??= []).push({ type, payload, ts: Date.now() });
}

export type Attribution = {
  visitorId?: string;
  sessionId?: string;
  cartId?: string;
  channel?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
};

declare global {
  interface Window {
    __ndAttribution?: () => Attribution;
  }
}

/** Dados de origem da visita (vazio se o visitante não consentiu com analytics). */
export function getAttribution(): Attribution {
  if (typeof window === "undefined") return {};
  return window.__ndAttribution?.() ?? {};
}
