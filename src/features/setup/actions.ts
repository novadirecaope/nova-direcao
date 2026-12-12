"use server";

import { randomUUID, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { hashPassword } from "better-auth/crypto";
import { db } from "@/server/db";
import { rateLimit } from "@/server/rate-limit";
import { audit } from "@/server/audit";
import { zodFieldErrors, type ActionResult } from "@/lib/action-result";

/**
 * Primeiro acesso: cria o administrador inicial pelo navegador.
 * Só funciona enquanto não existe nenhum usuário E com o SETUP_TOKEN definido na hospedagem.
 * Depois do primeiro administrador, a tela deixa de existir.
 */
const schema = z.object({
  token: z.string().min(1, "Informe o código de configuração"),
  name: z.string().min(2, "Informe o nome").max(80),
  email: z.string().email("E-mail inválido").max(160),
  password: z.string().min(10, "Mínimo de 10 caracteres").max(128),
});

function sameToken(a: string, b: string) {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export async function createFirstAdmin(_p: ActionResult, fd: FormData): Promise<ActionResult> {
  if (!(await rateLimit("setup", 5, 15 * 60_000))) return { ok: false, error: "Muitas tentativas. Aguarde 15 minutos." };
  const expected = process.env.SETUP_TOKEN;
  if (!expected) return { ok: false, error: "SETUP_TOKEN não está configurado na hospedagem." };
  const parsed = schema.safeParse({
    token: String(fd.get("token") ?? "").trim(),
    name: String(fd.get("name") ?? "").trim(),
    email: String(fd.get("email") ?? "").trim().toLowerCase(),
    password: String(fd.get("password") ?? ""),
  });
  if (!parsed.success) return { ok: false, error: "Revise os campos.", fieldErrors: zodFieldErrors(parsed.error) };
  if (!sameToken(parsed.data.token, expected)) return { ok: false, error: "Código de configuração incorreto.", fieldErrors: { token: "Código incorreto" } };

  const id = randomUUID();
  const hash = await hashPassword(parsed.data.password);
  try {
    await db.$transaction(async (tx) => {
      // Trava contra duas criações simultâneas
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(4242)`;
      if ((await tx.user.count()) > 0) throw new Error("EXISTS");
      await tx.user.create({ data: { id, name: parsed.data.name, email: parsed.data.email, role: "ADMIN", emailVerified: true } });
      await tx.account.create({ data: { id: randomUUID(), accountId: id, providerId: "credential", userId: id, password: hash } });
    });
  } catch (e) {
    if ((e as Error).message === "EXISTS") return { ok: false, error: "O administrador inicial já foi criado. Use a tela de login." };
    throw e;
  }
  await audit({ userId: id, action: "user.create", entity: "User", entityId: id, after: { email: parsed.data.email, role: "ADMIN", via: "primeiro-acesso" } });
  return { ok: true, message: "Administrador criado." };
}
