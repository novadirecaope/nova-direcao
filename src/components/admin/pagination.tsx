import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

export function Pagination({ page, totalPages, basePath, params }: { page: number; totalPages: number; basePath: string; params: Record<string, string | undefined> }) {
  if (totalPages <= 1) return null;
  const href = (p: number) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v) sp.set(k, v);
    sp.set("pagina", String(p));
    return `${basePath}?${sp.toString()}`;
  };
  return (
    <nav className="mt-6 flex items-center justify-between text-sm" aria-label="Paginação">
      <span className="text-ink-soft">Página {page} de {totalPages}</span>
      <div className="flex gap-2">
        {page > 1 ? (
          <Link href={href(page - 1)} className="inline-flex items-center gap-1 rounded-lg border border-line bg-white px-3 py-2 hover:border-navy-900"><ChevronLeft className="size-4" /> Anterior</Link>
        ) : null}
        {page < totalPages ? (
          <Link href={href(page + 1)} className="inline-flex items-center gap-1 rounded-lg border border-line bg-white px-3 py-2 hover:border-navy-900">Próxima <ChevronRight className="size-4" /></Link>
        ) : null}
      </div>
    </nav>
  );
}
