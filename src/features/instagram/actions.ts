"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/server/permissions";
import { audit } from "@/server/audit";
import type { ActionResult } from "@/lib/action-result";
import { instagramConfigured, syncInstagram } from "./sync";

export async function syncInstagramNow(): Promise<ActionResult> {
  const user = await requirePermission("content.manage");
  if (!instagramConfigured()) return { ok: false, error: "Integração não configurada: defina INSTAGRAM_ACCESS_TOKEN (ver README)." };
  try {
    const r = await syncInstagram();
    await audit({ userId: user.id, action: "instagram.sync", entity: "InstagramPost", after: r });
    revalidatePath("/", "layout");
    return { ok: true, message: r.created ? `${r.created} post(s) novo(s) importado(s).` : "Nenhum post novo." };
  } catch (e) {
    return { ok: false, error: `Falha ao sincronizar: ${(e as Error).message}` };
  }
}
