"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Star, Trash2 } from "lucide-react";
import { toggleProduct, deleteProduct, deleteDemoProducts } from "@/features/catalog/actions";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { cn } from "@/lib/utils";

export function ProductRowActions({ id, active, featured }: { id: string; active: boolean; featured: boolean }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  const btn = "grid size-9 place-items-center rounded-lg text-ink-soft transition hover:bg-surface hover:text-navy-900 disabled:opacity-50";
  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        className={btn}
        disabled={pending}
        title={active ? "Desativar (ocultar do site)" : "Ativar (mostrar no site)"}
        aria-label={active ? "Desativar produto" : "Ativar produto"}
        onClick={() => start(async () => { await toggleProduct(id, "active"); router.refresh(); })}
      >
        {active ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
      </button>
      <button
        type="button"
        className={cn(btn, featured && "text-amber-500 hover:text-amber-600")}
        disabled={pending}
        title={featured ? "Remover dos destaques da Home" : "Destacar na Home"}
        aria-label={featured ? "Remover destaque" : "Destacar na Home"}
        onClick={() => start(async () => { await toggleProduct(id, "featured"); router.refresh(); })}
      >
        <Star className={cn("size-4", featured && "fill-current")} />
      </button>
      <ConfirmButton className={cn(btn, "hover:text-brand-red-dark")} onConfirm={() => deleteProduct(id)} onDone={() => router.refresh()} confirmLabel="Excluir">
        <Trash2 className="size-4" aria-label="Excluir produto" />
      </ConfirmButton>
    </div>
  );
}

export function DeleteDemoButton({ count }: { count: number }) {
  const router = useRouter();
  return (
    <ConfirmButton
      onConfirm={deleteDemoProducts}
      onDone={() => router.refresh()}
      confirmLabel={`Excluir ${count} exemplo(s)`}
      className="shrink-0 rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm font-semibold text-amber-900 hover:bg-amber-100"
    >
      Excluir todos os exemplos
    </ConfirmButton>
  );
}
