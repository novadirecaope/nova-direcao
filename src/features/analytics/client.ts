"use client";

/**
 * Ponto único de rastreamento no navegador.
 * Nesta etapa apenas repassa ao dataLayer (GTM/GA4) quando houver consentimento;
 * a coleta própria (/api/track) é ligada na Etapa 5.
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
  }
}

export function track(type: string, payload: TrackPayload = {}) {
  if (typeof window === "undefined") return;
  window.__ndTrack?.(type, payload);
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
