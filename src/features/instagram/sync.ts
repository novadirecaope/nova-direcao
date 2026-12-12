import "server-only";
import { db } from "@/server/db";
import { saveImage, deleteImage } from "@/server/storage";

/**
 * Integração com a API do Instagram (Instagram API com login do Instagram, conta profissional).
 *
 * Credencial necessária: INSTAGRAM_ACCESS_TOKEN — token de longa duração (60 dias) gerado no
 * painel de desenvolvedores da Meta. O token é renovado automaticamente pelo cron diário e o
 * valor renovado fica salvo no banco (SiteSetting "instagramToken"). Ver README.
 *
 * As URLs de mídia da Meta expiram, por isso cada imagem é copiada para o nosso storage.
 */
const GRAPH = "https://graph.instagram.com";
const TOKEN_KEY = "instagramToken";
const KEEP = 12;

type StoredToken = { token: string; expiresAt: string | null; refreshedAt: string };

export async function getInstagramToken(): Promise<StoredToken | null> {
  const row = await db.siteSetting.findUnique({ where: { key: TOKEN_KEY } });
  const stored = row?.value as StoredToken | undefined;
  if (stored?.token) return stored;
  const env = process.env.INSTAGRAM_ACCESS_TOKEN;
  return env ? { token: env, expiresAt: null, refreshedAt: "" } : null;
}

export function instagramConfigured() {
  return Boolean(process.env.INSTAGRAM_ACCESS_TOKEN);
}

/** Renova o token de longa duração (válido por mais 60 dias). Precisa ter pelo menos 24 h. */
export async function refreshInstagramToken() {
  const current = await getInstagramToken();
  if (!current) throw new Error("INSTAGRAM_ACCESS_TOKEN não configurado.");
  const url = `${GRAPH}/refresh_access_token?grant_type=ig_refresh_token&access_token=${encodeURIComponent(current.token)}`;
  const res = await fetch(url, { cache: "no-store" });
  const json = (await res.json()) as { access_token?: string; expires_in?: number; error?: { message: string } };
  if (!res.ok || !json.access_token) throw new Error(json.error?.message ?? `Falha ao renovar token (${res.status})`);
  const value: StoredToken = {
    token: json.access_token,
    expiresAt: json.expires_in ? new Date(Date.now() + json.expires_in * 1000).toISOString() : null,
    refreshedAt: new Date().toISOString(),
  };
  await db.siteSetting.upsert({ where: { key: TOKEN_KEY }, create: { key: TOKEN_KEY, value }, update: { value } });
  return value;
}

type Media = { id: string; caption?: string; media_type: string; media_url?: string; thumbnail_url?: string; permalink: string; timestamp: string };

/** Busca os posts mais recentes e grava os novos. Posts ocultados no painel continuam ocultos. */
export async function syncInstagram() {
  const t = await getInstagramToken();
  if (!t) throw new Error("INSTAGRAM_ACCESS_TOKEN não configurado.");
  const fields = "id,caption,media_type,media_url,thumbnail_url,permalink,timestamp";
  const res = await fetch(`${GRAPH}/me/media?fields=${fields}&limit=${KEEP}&access_token=${encodeURIComponent(t.token)}`, { cache: "no-store" });
  const json = (await res.json()) as { data?: Media[]; error?: { message: string } };
  if (!res.ok || !json.data) throw new Error(json.error?.message ?? `Falha ao consultar o Instagram (${res.status})`);

  let created = 0;
  for (const m of json.data) {
    const exists = await db.instagramPost.findUnique({ where: { externalId: m.id }, select: { id: true } });
    if (exists) {
      await db.instagramPost.update({ where: { id: exists.id }, data: { caption: m.caption ?? null, permalink: m.permalink } });
      continue;
    }
    const src = m.media_type === "VIDEO" ? m.thumbnail_url : m.media_url;
    if (!src) continue;
    const img = await fetch(src);
    if (!img.ok) continue;
    const type = img.headers.get("content-type")?.split(";")[0] ?? "image/jpeg";
    const file = new File([await img.arrayBuffer()], `${m.id}.jpg`, { type });
    const imageUrl = await saveImage(file, "instagram");
    await db.instagramPost.create({
      data: { source: "API", externalId: m.id, imageUrl, caption: m.caption ?? null, permalink: m.permalink, postedAt: new Date(m.timestamp), visible: true },
    });
    created++;
  }

  // Mantém só os mais recentes vindos da API (posts manuais não são tocados)
  const old = await db.instagramPost.findMany({ where: { source: "API" }, orderBy: { postedAt: "desc" }, skip: 24 });
  for (const p of old) {
    await deleteImage(p.imageUrl);
    await db.instagramPost.delete({ where: { id: p.id } });
  }
  await db.siteSetting.upsert({
    where: { key: "instagramSync" },
    create: { key: "instagramSync", value: { at: new Date().toISOString(), created } },
    update: { value: { at: new Date().toISOString(), created } },
  });
  return { created, total: json.data.length };
}

/** Cron: renova o token quando faltar menos de 15 dias e sincroniza. */
export async function instagramCron() {
  const t = await getInstagramToken();
  if (!t) return { skipped: "sem token" };
  const expires = t.expiresAt ? new Date(t.expiresAt).getTime() : 0;
  if (!expires || expires - Date.now() < 15 * 86_400_000) await refreshInstagramToken();
  return syncInstagram();
}
