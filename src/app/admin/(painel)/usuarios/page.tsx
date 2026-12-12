import Link from "next/link";
import { requirePermission } from "@/server/permissions";
import { db } from "@/server/db";
import { PageHeader } from "@/components/admin/page-header";
import { UserEditor } from "@/components/admin/users/user-editor";
import { TIMEZONE } from "@/lib/dates";

export const metadata = { title: "Usuários" };

export default async function UsersPage() {
  const me = await requirePermission("users.manage");
  const users = await db.user.findMany({
    orderBy: [{ active: "desc" }, { name: "asc" }],
    select: { id: true, name: true, email: true, role: true, active: true, createdAt: true, sessions: { orderBy: { updatedAt: "desc" }, take: 1, select: { updatedAt: true } } },
  });
  const fmt = (d: Date) => d.toLocaleString("pt-BR", { timeZone: TIMEZONE, dateStyle: "short", timeStyle: "short" });
  return (
    <>
      <PageHeader
        title="Usuários e permissões"
        description="Só administradores veem esta área. Senhas são guardadas com hash e nunca aparecem no painel."
        actions={<Link href="/admin/auditoria" className="inline-flex h-10 items-center rounded-lg border border-line bg-white px-4 text-sm font-semibold text-navy-900 hover:bg-surface">Ver auditoria</Link>}
      />
      <UserEditor
        meId={me.id}
        users={users.map((u) => ({ id: u.id, name: u.name, email: u.email, role: u.role, active: u.active, createdAt: fmt(u.createdAt), lastSeen: u.sessions[0] ? fmt(u.sessions[0].updatedAt) : null }))}
      />
    </>
  );
}
