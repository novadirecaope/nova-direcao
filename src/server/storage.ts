import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile, unlink } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { createClient } from "@supabase/supabase-js";

/**
 * Armazenamento de imagens.
 * - Produção: Supabase Storage (SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY + bucket público).
 * - Desenvolvimento sem Supabase: grava em ./.uploads e serve por /uploads/... (rota própria).
 *   Não use em produção na Vercel, cujo disco é temporário.
 */
const bucket = process.env.SUPABASE_STORAGE_BUCKET ?? "midia";
const supabase =
  process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
    ? createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } })
    : null;

export const LOCAL_DIR = path.join(process.cwd(), ".uploads");
export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/avif"];

export class UploadError extends Error {}

/** Valida, redimensiona (máx. 1800 px), converte para WebP e salva. Retorna a URL pública. */
export async function saveImage(file: File, folder: string): Promise<string> {
  if (!ALLOWED.includes(file.type)) throw new UploadError("Formato não suportado. Use JPG, PNG, WebP ou AVIF.");
  if (file.size > MAX_UPLOAD_BYTES) throw new UploadError("Imagem acima de 8 MB.");

  const input = Buffer.from(await file.arrayBuffer());
  let output: Buffer;
  try {
    output = await sharp(input)
      .rotate()
      .resize({ width: 1800, height: 1800, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 84 })
      .toBuffer();
  } catch {
    throw new UploadError("Arquivo de imagem inválido.");
  }

  const safeFolder = folder.replace(/[^a-z0-9/-]/gi, "");
  const key = `${safeFolder}/${new Date().getFullYear()}/${randomUUID()}.webp`;

  if (supabase) {
    const { error } = await supabase.storage.from(bucket).upload(key, output, {
      contentType: "image/webp",
      cacheControl: "31536000",
      upsert: false,
    });
    if (error) throw new UploadError(`Falha no envio ao storage: ${error.message}`);
    return supabase.storage.from(bucket).getPublicUrl(key).data.publicUrl;
  }

  if (process.env.VERCEL) throw new UploadError("Storage não configurado. Defina SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY.");
  const dest = path.join(LOCAL_DIR, key);
  await mkdir(path.dirname(dest), { recursive: true });
  await writeFile(dest, output);
  return `/uploads/${key}`;
}

/** Remove uma imagem salva por saveImage. Falhas são ignoradas (o registro no banco é o que importa). */
export async function deleteImage(url: string) {
  try {
    if (supabase) {
      const marker = `/object/public/${bucket}/`;
      const i = url.indexOf(marker);
      if (i >= 0) await supabase.storage.from(bucket).remove([url.slice(i + marker.length)]);
      return;
    }
    if (url.startsWith("/uploads/")) await unlink(path.join(LOCAL_DIR, url.slice("/uploads/".length)));
  } catch {
    /* ignora */
  }
}
