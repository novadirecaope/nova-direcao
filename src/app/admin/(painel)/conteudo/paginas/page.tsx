import Link from "next/link";
import { Pencil } from "lucide-react";
import { requirePermission } from "@/server/permissions";
import { db } from "@/server/db";
import { Badge, Card } from "@/components/ui/card";
import { TIMEZONE } from "@/lib/dates";

export const metadata = { title: "Páginas" };

export default async function PagesList() {
  await requirePermission("content.manage");
  const pages = await db.contentPage.findMany({ orderBy: { slug: "asc" } });
  return (
    <Card className="divide-y divide-line overflow-hidden">
      {pages.map((p) => (
        <Link key={p.id} href={`/admin/conteudo/paginas/${p.slug}`} className="flex items-center gap-3 p-4 hover:bg-surface">
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-navy-900">{p.title}</p>
            <p className="text-xs text-ink-soft">/{p.slug} · atualizada em {p.updatedAt.toLocaleDateString("pt-BR", { timeZone: TIMEZONE })}</p>
            <div className="mt-1.5 flex gap-1.5">
              {p.published ? <Badge tone="green">Publicada</Badge> : <Badge tone="gray">Rascunho</Badge>}
              {p.needsValidation ? <Badge tone="amber">Aguardando validação da empresa</Badge> : null}
            </div>
          </div>
          <Pencil className="size-4 text-ink-soft" />
        </Link>
      ))}
    </Card>
  );
}
