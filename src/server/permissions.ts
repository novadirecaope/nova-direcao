import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "./auth";

export type Role = "ADMIN" | "GERENTE" | "ATENDENTE";

/** O que cada papel pode fazer. Conferido no servidor em toda página e ação do painel. */
export const PERMISSIONS = {
  "dashboard.view": ["ADMIN", "GERENTE", "ATENDENTE"],
  "orders.view": ["ADMIN", "GERENTE", "ATENDENTE"],
  "orders.update": ["ADMIN", "GERENTE", "ATENDENTE"],
  "catalog.view": ["ADMIN", "GERENTE", "ATENDENTE"],
  "catalog.manage": ["ADMIN", "GERENTE"],
  "analytics.view": ["ADMIN", "GERENTE"],
  "content.manage": ["ADMIN", "GERENTE"],
  "reports.view": ["ADMIN", "GERENTE"],
  "users.manage": ["ADMIN"],
  "settings.manage": ["ADMIN"],
  "audit.view": ["ADMIN"],
} as const satisfies Record<string, readonly Role[]>;

export type Permission = keyof typeof PERMISSIONS;

export function can(role: string | undefined | null, permission: Permission) {
  return !!role && (PERMISSIONS[permission] as readonly string[]).includes(role);
}

export async function getSession() {
  return auth.api.getSession({ headers: await headers() });
}

/** Exige usuário logado e ativo; redireciona para o login se não houver. */
export async function requireUser() {
  const session = await getSession();
  if (!session || session.user.active === false) redirect("/admin/login");
  return session.user as typeof session.user & { role: Role };
}

/** Exige uma permissão específica. Use em páginas e Server Actions do painel. */
export async function requirePermission(permission: Permission) {
  const user = await requireUser();
  if (!can(user.role, permission)) redirect("/admin?erro=sem-permissao");
  return user;
}
