import "server-only";
import { headers } from "next/headers";

/**
 * Limite de requisições por IP em memória (janela deslizante).
 * Suficiente para um projeto deste porte; em várias instâncias serverless o limite é
 * por instância. Para limite global, configure UPSTASH_REDIS_REST_URL/TOKEN (ver README).
 */
const buckets = new Map<string, number[]>();

export async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "0.0.0.0";
}

export async function rateLimit(key: string, limit: number, windowMs: number): Promise<boolean> {
  const id = `${key}:${await clientIp()}`;
  const now = Date.now();
  const hits = (buckets.get(id) ?? []).filter((t) => now - t < windowMs);
  if (hits.length >= limit) {
    buckets.set(id, hits);
    return false;
  }
  hits.push(now);
  buckets.set(id, hits);
  if (buckets.size > 10_000) {
    for (const [k, v] of buckets) if (!v.some((t) => now - t < windowMs)) buckets.delete(k);
  }
  return true;
}
