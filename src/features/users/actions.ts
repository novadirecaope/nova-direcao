"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { hashPassword } from "better-auth/crypto";
import { db } from "@/server/db";
import { requirePermission } from "@/server/permissions";
import { audit } from "@/server/audit";
import { zodFieldErrors, type ActionResult } from "@/lib/action-result";

const ROLES = ["ADMIN", "GERENTE", "ATENDENTE"] as const;
const password = z.string().min(10, "Mínimo de 10 caracteres").max(128);

const createSchema = z.object({
  name: z.string().min(2, "Informe o nome").max(80),
  email: z.string().email("E-mail inválido").max(160),
  role: z.enum(ROLES),
  password,
});

async function activeAdmins(excludeId?: string) {
  return db.user.count({ where: { role: "ADMIN", active: true, ...(excludeId ? { id: { not: excludeId } } : {}) } });
}

export async function createUser(_p: ActionResult, fd: FormData): Promise<ActionResult> {
  const me = await requirePermission("users.manage");
  const parsed = createSchema.safeParse({ name: String(fd.get("name") ?? "").trim(), email: String(fd.get("email") ?? "").trim().toLowerCase(), role: fd.get("role"), password: String(fd.get("password") ?? "") });
  if (!parsed.success) return { ok: false, error: "Revise os campos.", fieldErrors: zodFieldErrors(parsed.error) };
  const { name, email, role } = parsed.data;
  if (await db.user.findUnique({ where: { email } })) return { ok: false, error: "Já existe um usuário com este e-mail.", fieldErrors: { email: "E-mail já cadastrado" } };
  const id = randomUUID();
  const hash = await hashPassword(parsed.data.password);
  await db.$transaction([
    db.user.create({ data: { id, name, email, role, emailVerified: true } }),
    db.account.create({ data: { id: randomUUID(), accountId: id, providerId: "credential", userId: id, password: hash } }),
  ]);
  await audit({ userId: me.id, action: "user.create", entity: "User", entityId: id, after: { name, email, role } });
  revalidatePath("/admin/usuarios");
  return { ok: true, message: `Usuário criado. Envie a senha inicial para ${name} por um canal seguro.` };
}

const updateSchema = z.object({ id: z.string().min(1), name: z.string().min(2, "Informe o nome").max(80), role: z.enum(ROLES), active: z.boolean() });

export async function updateUser(_p: ActionResult, fd: FormData): Promise<ActionResult> {
  const me = await requirePermission("users.manage");
  const parsed = updateSchema.safeParse({ id: fd.get("id"), name: String(fd.get("name") ?? "").trim(), role: fd.get("role"), active: fd.get("active") === "on" });
  if (!parsed.success) return { ok: false, error: "Revise os campos.", fieldErrors: zodFieldErrors(parsed.error) };
  const { id, name, role, active } = parsed.data;
  const before = await db.user.findUnique({ where: { id }, select: { name: true, role: true, active: true } });
  if (!before) return { ok: false, error: "Usuário não encontrado." };
  if (id === me.id && (role !== "ADMIN" || !active)) return { ok: false, error: "Você não pode remover o seu próprio acesso de administrador." };
  if (before.role === "ADMIN" && (role !== "ADMIN" || !active) && (await activeAdmins(id)) === 0) return { ok: false, error: "É preciso manter pelo menos um administrador ativo." };
  await db.user.update({ where: { id }, data: { name, role, active } });
  // Desativar ou mudar o papel encerra as sessões abertas, para valer imediatamente
  if (!active || role !== before.role) await db.session.deleteMany({ where: { userId: id } });
  await audit({ userId: me.id, action: "user.update", entity: "User", entityId: id, before, after: { name, role, active } });
  revalidatePath("/admin/usuarios");
  return { ok: true, message: "Usuário atualizado." };
}

export async function resetUserPassword(_p: ActionResult, fd: FormData): Promise<ActionResult> {
  const me = await requirePermission("users.manage");
  const id = String(fd.get("id") ?? "");
  const parsed = password.safeParse(String(fd.get("password") ?? ""));
  if (!parsed.success) return { ok: false, error: "Senha inválida.", fieldErrors: { password: parsed.error.issues[0].message } };
  const user = await db.user.findUnique({ where: { id }, select: { id: true } });
  if (!user) return { ok: false, error: "Usuário não encontrado." };
  const hash = await hashPassword(parsed.data);
  const account = await db.account.findFirst({ where: { userId: id, providerId: "credential" } });
  if (account) await db.account.update({ where: { id: account.id }, data: { password: hash } });
  else await db.account.create({ data: { id: randomUUID(), accountId: id, providerId: "credential", userId: id, password: hash } });
  if (id !== me.id) await db.session.deleteMany({ where: { userId: id } });
  await audit({ userId: me.id, action: "user.password_reset", entity: "User", entityId: id });
  return { ok: true, message: "Senha redefinida. As sessões abertas desse usuário foram encerradas." };
}
