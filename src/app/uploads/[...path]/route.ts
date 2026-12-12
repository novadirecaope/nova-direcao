import { readFile } from "node:fs/promises";
import path from "node:path";
import { LOCAL_DIR } from "@/server/storage";

/** Serve imagens gravadas localmente (somente quando o Supabase Storage não está configurado). */
export async function GET(_req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const parts = (await params).path;
  const file = path.normalize(path.join(LOCAL_DIR, ...parts));
  if (!file.startsWith(LOCAL_DIR + path.sep) || !file.endsWith(".webp")) return new Response("Not found", { status: 404 });
  try {
    const data = await readFile(file);
    return new Response(new Uint8Array(data), { headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, immutable" } });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
