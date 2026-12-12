import { requirePermission } from "@/server/permissions";
import { db } from "@/server/db";
import type { Prisma } from "@/generated/prisma/client";
import { PageHeader } from "@/components/admin/page-header";
import { Pagination } from "@/components/admin/pagination";
import { Card } from "@/components/ui/card";
import { TIMEZONE } from "@/lib/dates";

export const metadata = { title: "Auditoria" };
const PAGE_SIZE = 50;

const ACTION_LABEL: Record<string, string> = {
  "product.create": "Criou produto", "product.update": "Editou produto", "product.delete": "Excluiu produto", "product.toggle": "Ativou/desativou produto",
  "product.image.add": "Enviou imagem de produto", "category.create": "Criou categoria", "category.update": "Editou categoria", "category.delete": "Excluiu categoria",
  "brand.create": "Criou marca", "brand.update": "Editou marca", "brand.delete": "Excluiu marca", "order.status": "Alterou status de pedido",
  "settings.update": "Alterou configurações", "page.update": "Editou página", "unit.create": "Criou unidade", "unit.update": "Editou unidade", "unit.delete": "Excluiu unidade",
  "banner.create": "Criou banner", "banner.update": "Editou banner", "banner.delete": "Excluiu banner",
  "instagram.create": "Adicionou post", "instagram.update": "Editou post", "instagram.delete": "Excluiu post", "instagram.toggle": "Mostrou/ocultou post", "instagram.sync": "Sincronizou Instagram",
  "user.create": "Criou usuário", "user.update": "Editou usuário", "user.password_reset": "Redefiniu senha", "report.export": "Exportou relatório",
};

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ pagina?: string; entidade?: string; usuario?: string }> }) {
  await requirePermission("audit.view");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.pagina) || 1);
  const where: Prisma.AuditLogWhereInput = { ...(sp.entidade ? { entity: sp.entidade } : {}), ...(sp.usuario ? { userId: sp.usuario } : {}) };
  const [logs, total, entities, users] = await Promise.all([
    db.auditLog.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE, include: { user: { select: { name: true } } } }),
    db.auditLog.count({ where }),
    db.auditLog.groupBy({ by: ["entity"], _count: { _all: true }, orderBy: { entity: "asc" } }),
    db.user.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);

  return (
    <>
      <PageHeader title="Auditoria" description="Registro de quem alterou o quê no painel. Não pode ser editado." />
      <form className="mb-4 flex flex-wrap gap-2">
        <select name="entidade" defaultValue={sp.entidade ?? ""} className="h-10 rounded-lg border border-line bg-white px-3 text-sm">
          <option value="">Todas as áreas</option>
          {entities.map((e) => <option key={e.entity} value={e.entity}>{e.entity} ({e._count._all})</option>)}
        </select>
        <select name="usuario" defaultValue={sp.usuario ?? ""} className="h-10 rounded-lg border border-line bg-white px-3 text-sm">
          <option value="">Todos os usuários</option>
          {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
        </select>
        <button className="h-10 rounded-lg bg-navy-900 px-4 text-sm font-semibold text-white">Filtrar</button>
      </form>
      <Card className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-surface text-left text-xs text-ink-soft">
            <tr><th className="px-4 py-2 font-semibold">Quando</th><th className="px-4 py-2 font-semibold">Quem</th><th className="px-4 py-2 font-semibold">Ação</th><th className="px-4 py-2 font-semibold">Registro</th><th className="px-4 py-2 font-semibold">IP</th></tr>
          </thead>
          <tbody>
            {logs.map((l) => (
              <tr key={l.id} className="border-t border-line align-top">
                <td className="whitespace-nowrap px-4 py-2 text-ink-soft">{l.createdAt.toLocaleString("pt-BR", { timeZone: TIMEZONE, dateStyle: "short", timeStyle: "medium" })}</td>
                <td className="px-4 py-2">{l.user?.name ?? "Sistema"}</td>
                <td className="px-4 py-2">
                  {ACTION_LABEL[l.action] ?? l.action}
                  {l.after || l.before ? (
                    <details className="mt-1 text-xs text-ink-soft">
                      <summary className="cursor-pointer">Detalhes</summary>
                      <pre className="mt-1 max-w-[520px] overflow-auto whitespace-pre-wrap rounded bg-surface p-2">{JSON.stringify({ antes: l.before ?? undefined, depois: l.after ?? undefined }, null, 2)}</pre>
                    </details>
                  ) : null}
                </td>
                <td className="px-4 py-2 text-ink-soft">{l.entity}{l.entityId ? ` · ${l.entityId.slice(0, 12)}` : ""}</td>
                <td className="px-4 py-2 text-ink-soft">{l.ip ?? "—"}</td>
              </tr>
            ))}
            {logs.length === 0 ? <tr><td colSpan={5} className="p-8 text-center text-ink-soft">Nenhum registro.</td></tr> : null}
          </tbody>
        </table>
      </Card>
      <Pagination page={page} totalPages={Math.ceil(total / PAGE_SIZE)} basePath="/admin/auditoria" params={{ entidade: sp.entidade, usuario: sp.usuario }} />
    </>
  );
}
