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
