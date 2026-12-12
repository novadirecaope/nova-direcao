"use client";

export type Consent = { analytics: boolean; marketing: boolean; v: 1; at: string };
const KEY = "nd-consent";

export function readConsent(): Consent | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const c = JSON.parse(raw) as Consent;
    return c.v === 1 ? c : null;
  } catch {
    return null;
  }
}

export function saveConsent(c: { analytics: boolean; marketing: boolean }) {
  const value: Consent = { ...c, v: 1, at: new Date().toISOString() };
  localStorage.setItem(KEY, JSON.stringify(value));
  if (!c.analytics) {
    // Revogou: apaga identificadores anônimos
    for (const k of ["nd-vid", "nd-sess", "nd-cart-id", "nd-q"]) localStorage.removeItem(k);
  }
  window.dispatchEvent(new CustomEvent("nd-consent", { detail: value }));
  return value;
}
