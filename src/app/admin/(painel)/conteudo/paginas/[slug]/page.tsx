import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { requirePermission } from "@/server/permissions";
import { db } from "@/server/db";
import { ContentPageForm } from "@/components/admin/content/settings-forms";

export const metadata = { title: "Editar página" };

export default async function EditPage({ params }: { params: Promise<{ slug: string }> }) {
  await requirePermission("content.manage");
  const { slug } = await params;
  const page = await db.contentPage.findUnique({ where: { slug } });
  if (!page) notFound();
  const pending = (page.body.match(/\[VALIDAR\]/g) ?? []).length;
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-sm">
        <Link href="/admin/conteudo/paginas" className="inline-flex items-center gap-1 text-ink-soft hover:text-navy-900"><ArrowLeft className="size-4" /> Páginas</Link>
        <Link href={`/${page.slug}`} target="_blank" className="inline-flex items-center gap-1 text-navy-700 hover:underline">Ver no site <ExternalLink className="size-3.5" /></Link>
      </div>
      {pending ? (
        <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-800">
          Esta página tem {pending} trecho(s) marcados com [VALIDAR]. Eles precisam ser confirmados pela empresa (e, se for o caso, pelo jurídico) antes de remover a marcação.
        </p>
      ) : null}
      <ContentPageForm page={page} />
    </>
  );
}
