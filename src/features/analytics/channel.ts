/** Classifica a origem da visita a partir de UTM e referrer. */
export function detectChannel(referrer: string, utm: { source?: string | null; medium?: string | null }, ownHost: string): string {
  const src = (utm.source ?? "").toLowerCase();
  const med = (utm.medium ?? "").toLowerCase();
  if (med && /(cpc|ppc|paid|ads|pago)/.test(med)) return "pago";
  if (src) {
    if (src.includes("instagram") || src === "ig") return "instagram";
    if (src.includes("facebook") || src === "fb") return "facebook";
    if (src.includes("whatsapp") || src === "wa") return "whatsapp";
    if (src.includes("google")) return med === "organic" ? "organico" : "pago";
    return "campanha";
  }
  if (!referrer) return "direto";
  let host = "";
  try { host = new URL(referrer).hostname.replace(/^www\./, ""); } catch { return "direto"; }
  if (!host || host === ownHost.replace(/^www\./, "")) return "direto";
  if (/instagram\.com$/.test(host)) return "instagram";
  if (/(facebook\.com|fb\.com|fb\.me|m\.facebook\.com|l\.facebook\.com)$/.test(host)) return "facebook";
  if (/(whatsapp\.com|wa\.me)$/.test(host)) return "whatsapp";
  if (/(google\.|bing\.com|yahoo\.|duckduckgo\.com|ecosia\.org)/.test(host)) return "organico";
  return "referencia";
}

export const CHANNEL_LABEL: Record<string, string> = {
  direto: "Direto",
  organico: "Busca orgânica",
  instagram: "Instagram",
  facebook: "Facebook",
  whatsapp: "WhatsApp",
  pago: "Anúncios pagos",
  campanha: "Campanhas (UTM)",
  referencia: "Outros sites",
};
