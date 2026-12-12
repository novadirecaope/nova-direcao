"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { readConsent, type Consent } from "@/features/analytics/consent";
import { detectChannel } from "@/features/analytics/channel";
import { useCart } from "@/features/cart/store";
import type { TrackPayload } from "@/features/analytics/client";

/**
 * Coleta de eventos própria. Só funciona com consentimento de "análise".
 * Eventos são enviados em lote para /api/track (sendBeacon ao sair da página).
 * Com consentimento de "marketing", os mesmos eventos vão para o dataLayer (GTM/GA4).
 */
const SESSION_TIMEOUT = 30 * 60 * 1000;
type Sess = { id: string; lastSeen: number; landingPath: string; referrer: string; channel: string; utmSource?: string; utmMedium?: string; utmCampaign?: string; device: string; sent?: boolean };
type QueuedEvent = TrackPayload & { id: string; type: string; path: string; ts: number };

function uuid() {
  return crypto.randomUUID();
}

function device() {
  const w = window.innerWidth;
  return w < 768 ? "mobile" : w < 1024 ? "tablet" : "desktop";
}

export function Tracker({ gtmId }: { gtmId?: string }) {
  const pathname = usePathname();
  const consent = useRef<Consent | null>(null);
  const queue = useRef<QueuedEvent[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const gtmLoaded = useRef(false);

  function getVisitor() {
    let v = localStorage.getItem("nd-vid");
    if (!v) { v = uuid(); localStorage.setItem("nd-vid", v); }
    return v;
  }

  function getSession(): Sess {
    const now = Date.now();
    let s: Sess | null = null;
    try { s = JSON.parse(localStorage.getItem("nd-sess") ?? "null"); } catch { s = null; }
    if (!s || now - s.lastSeen > SESSION_TIMEOUT) {
      const url = new URL(window.location.href);
      const utm = { source: url.searchParams.get("utm_source"), medium: url.searchParams.get("utm_medium") };
      s = {
        id: uuid(),
        lastSeen: now,
        landingPath: url.pathname,
        referrer: document.referrer.slice(0, 500),
        channel: detectChannel(document.referrer, utm, window.location.hostname),
        utmSource: utm.source ?? undefined,
        utmMedium: utm.medium ?? undefined,
        utmCampaign: url.searchParams.get("utm_campaign") ?? undefined,
        device: device(),
      };
      queue.current.push({ id: uuid(), type: "session_start", path: url.pathname, ts: now });
      persist();
    }
    s.lastSeen = now;
    localStorage.setItem("nd-sess", JSON.stringify(s));
    return s;
  }

  // A fila fica salva no navegador até o servidor confirmar o recebimento. Se a página
  // fechar antes do envio, ela é reenviada na próxima visita (o servidor descarta duplicados).
  function persist() {
    try { localStorage.setItem("nd-q", JSON.stringify(queue.current.slice(-200))); } catch { /* cheio */ }
  }

  function flush(useBeacon = false) {
    if (!consent.current?.analytics || queue.current.length === 0) return;
    const events = queue.current.slice(0, 50);
    const s = getSession();
    const body = JSON.stringify({
      visitorId: getVisitor(),
      session: { id: s.id, landingPath: s.landingPath, referrer: s.referrer, channel: s.channel, utmSource: s.utmSource, utmMedium: s.utmMedium, utmCampaign: s.utmCampaign, device: s.device },
      events,
    });
    if (useBeacon && navigator.sendBeacon) {
      navigator.sendBeacon("/api/track", new Blob([body], { type: "application/json" }));
      return;
    }
    const ids = new Set(events.map((e) => e.id));
    queue.current = queue.current.filter((e) => !ids.has(e.id));
    persist();
    fetch("/api/track", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true })
      .then((res) => {
        if (!res.ok && res.status !== 400) throw new Error(String(res.status));
      })
      .catch(() => {
        queue.current = [...events, ...queue.current];
        persist();
      });
    if (queue.current.length) schedule();
  }

  function schedule() {
    if (timer.current) return;
    timer.current = setTimeout(() => { timer.current = null; flush(); }, 600);
  }

  function push(type: string, payload: TrackPayload = {}, ts = Date.now()) {
    const c = consent.current;
    if (c?.marketing) {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event: `nd_${type}`, ...payload });
    }
    if (!c?.analytics) return;
    getSession();
    queue.current.push({ id: uuid(), type, path: window.location.pathname, ts, ...payload });
    persist();
    schedule();
  }

  function loadGtm() {
    if (!gtmId || gtmLoaded.current || !consent.current?.marketing) return;
    gtmLoaded.current = true;
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
    const s = document.createElement("script");
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtmId)}`;
    document.head.appendChild(s);
  }

  // Inicialização, consentimento e cliques rastreados
  useEffect(() => {
    consent.current = readConsent();
    window.__ndTrack = push;
    if (consent.current?.analytics) {
      try {
        const saved = JSON.parse(localStorage.getItem("nd-q") ?? "[]") as QueuedEvent[];
        if (Array.isArray(saved) && saved.length) { queue.current = [...saved, ...queue.current]; schedule(); }
      } catch { localStorage.removeItem("nd-q"); }
    }
    for (const p of window.__ndPending?.splice(0) ?? []) push(p.type, p.payload, p.ts);
    window.__ndAttribution = () => {
      if (!consent.current?.analytics) return {};
      const s = getSession();
      return {
        visitorId: getVisitor(),
        sessionId: s.id,
        cartId: localStorage.getItem("nd-cart-id") ?? undefined,
        channel: s.channel,
        utmSource: s.utmSource,
        utmMedium: s.utmMedium,
        utmCampaign: s.utmCampaign,
      };
    };
    loadGtm();

    const onConsent = (e: Event) => {
      consent.current = (e as CustomEvent<Consent>).detail;
      loadGtm();
      if (consent.current.analytics) push("page_view");
      else { queue.current = []; localStorage.removeItem("nd-q"); }
    };
    const onClick = (e: MouseEvent) => {
      const el = (e.target as HTMLElement).closest<HTMLElement>("[data-track]");
      if (!el) return;
      const type = el.dataset.track!;
      push(type, {
        productId: el.dataset.trackProduct,
        categoryId: el.dataset.trackCategory,
        metadata: { source: el.dataset.trackSource, list: el.dataset.trackList },
      });
      if (type === "whatsapp_click") flush(true);
    };
    const onHide = () => { if (document.visibilityState === "hidden") flush(true); };
    window.addEventListener("nd-consent", onConsent);
    document.addEventListener("click", onClick, { capture: true });
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", () => flush(true));
    return () => {
      window.removeEventListener("nd-consent", onConsent);
      document.removeEventListener("click", onClick, { capture: true });
      document.removeEventListener("visibilitychange", onHide);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Visualização de página a cada navegação
  useEffect(() => {
    push("page_view");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  // Espelha o carrinho no servidor (para carrinhos abandonados), só com consentimento
  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | null = null;
    let last = "";
    const unsub = useCart.subscribe((state) => {
      if (!consent.current?.analytics) return;
      const items = state.lines.map((l) => ({ productId: l.productId, quantity: l.quantity }));
      const sig = JSON.stringify(items);
      if (sig === last) return;
      last = sig;
      if (t) clearTimeout(t);
      t = setTimeout(async () => {
        const s = getSession();
        const cartId = localStorage.getItem("nd-cart-id");
        if (items.length === 0 && !cartId) return;
        try {
          const res = await fetch("/api/cart", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ cartId, visitorId: getVisitor(), sessionId: s.id, items }),
          });
          const json = await res.json();
          if (json.cartId) localStorage.setItem("nd-cart-id", json.cartId);
          else localStorage.removeItem("nd-cart-id");
        } catch { /* ignora */ }
      }, 1200);
    });
    return () => { unsub(); if (t) clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}
