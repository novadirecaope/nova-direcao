"use client";

import { formDataOf } from "@/components/admin/content/action-form";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ImagePlus, LoaderCircle, Pencil, Plus, Trash2, X } from "lucide-react";
import { saveCategory, deleteCategory, saveBrand, deleteBrand, removeCategoryImage } from "@/features/catalog/actions";
import type { ActionResult } from "@/lib/action-result";
import { Button } from "@/components/ui/button";
import { Card, Badge } from "@/components/ui/card";
import { Field, Input, Textarea } from "@/components/ui/form";
import { ConfirmButton } from "@/components/admin/confirm-button";

export type TaxonomyItem = {
  id: string;
  name: string;
  slug: string;
  active: boolean;
  description?: string | null;
  sortOrder?: number;
  imageUrl?: string | null;
  count: number;
};

export function TaxonomyEditor({ kind, items }: { kind: "category" | "brand"; items: TaxonomyItem[] }) {
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const label = kind === "category" ? "categoria" : "marca";
  return (
    <div className="space-y-3">
      {editing === "new" ? (
        <ItemForm kind={kind} onClose={() => setEditing(null)} />
      ) : (
        <Button onClick={() => setEditing("new")}><Plus className="size-4" /> Nova {label}</Button>
      )}
      <Card className="divide-y divide-line overflow-hidden">
        {items.length === 0 ? <p className="p-8 text-center text-sm text-ink-soft">Nenhuma {label} cadastrada.</p> : null}
        {items.map((it) =>
          editing === it.id ? (
            <div key={it.id} className="p-3"><ItemForm kind={kind} item={it} onClose={() => setEditing(null)} /></div>
          ) : (
            <Row key={it.id} kind={kind} item={it} onEdit={() => setEditing(it.id)} />
          ),
        )}
      </Card>
    </div>
  );
}

function Row({ kind, item, onEdit }: { kind: "category" | "brand"; item: TaxonomyItem; onEdit: () => void }) {
  const router = useRouter();
  const file = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function upload(f: File | undefined) {
    if (!f) return;
    setUploading(true);
    setError(null);
    const fd = new FormData();
    fd.set("file", f);
    fd.set("target", kind);
    fd.set("id", item.id);
    const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
    if (!res.ok) setError((await res.json()).error ?? "Falha no envio");
    setUploading(false);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
      {kind === "category" ? (
        <div className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-surface">
          {item.imageUrl ? <Image src={item.imageUrl} alt="" fill sizes="56px" className="object-cover" /> : null}
        </div>
      ) : null}
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-navy-900">{item.name}</p>
        <p className="text-xs text-ink-soft">/{kind === "category" ? `categorias/${item.slug}` : item.slug} · {item.count} produto(s)</p>
        <div className="mt-1.5 flex gap-1.5">{item.active ? <Badge tone="green">Ativa</Badge> : <Badge tone="gray">Inativa</Badge>}</div>
        {error ? <p className="mt-1 text-xs text-brand-red-dark">{error}</p> : null}
      </div>
      <div className="flex flex-wrap items-center gap-1">
        {kind === "category" ? (
          <>
            <button type="button" onClick={() => file.current?.click()} className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm text-ink-soft hover:bg-surface hover:text-navy-900">
              {uploading ? <LoaderCircle className="size-4 animate-spin" /> : <ImagePlus className="size-4" />} {item.imageUrl ? "Trocar imagem" : "Imagem"}
            </button>
            {item.imageUrl ? (
              <button type="button" onClick={async () => { await removeCategoryImage(item.id); router.refresh(); }} className="grid size-9 place-items-center rounded-lg text-ink-soft hover:bg-surface" aria-label="Remover imagem"><X className="size-4" /></button>
            ) : null}
            <input ref={file} type="file" accept="image/*" hidden onChange={(e) => upload(e.target.files?.[0])} />
          </>
        ) : null}
        <button type="button" onClick={onEdit} className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm text-ink-soft hover:bg-surface hover:text-navy-900"><Pencil className="size-4" /> Editar</button>
        <ConfirmButton
          onConfirm={() => (kind === "category" ? deleteCategory(item.id) : deleteBrand(item.id))}
          onDone={() => router.refresh()}
          confirmLabel="Excluir"
          className="grid size-9 place-items-center rounded-lg text-ink-soft hover:bg-brand-red-soft hover:text-brand-red-dark"
        >
          <Trash2 className="size-4" aria-label="Excluir" />
        </ConfirmButton>
      </div>
    </div>
  );
}

function ItemForm({ kind, item, onClose }: { kind: "category" | "brand"; item?: TaxonomyItem; onClose: () => void }) {
  const router = useRouter();
  const [state, action, pending] = useActionState<ActionResult, FormData>(kind === "category" ? saveCategory : saveBrand, { ok: true });
  const submitted = useRef(false);
  const fe = state.ok ? {} : (state.fieldErrors ?? {});

  useEffect(() => {
    if (submitted.current && state.ok && !pending) {
      submitted.current = false;
      router.refresh();
      onClose();
    }
  }, [state, pending, router, onClose]);

  return (
    <Card className="p-4 sm:p-5">
      <form onSubmit={(e) => { e.preventDefault(); submitted.current = true; const fd = formDataOf(e); startTransition(() => action(fd)); }} className="grid gap-3 sm:grid-cols-2">
        {item ? <input type="hidden" name="id" value={item.id} /> : null}
        <Field label="Nome" htmlFor={`name-${item?.id ?? "new"}`} error={fe.name}>
          <Input id={`name-${item?.id ?? "new"}`} name="name" defaultValue={item?.name} required autoFocus />
        </Field>
        <Field label="URL (opcional)" htmlFor={`slug-${item?.id ?? "new"}`} error={fe.slug} hint="Gerada a partir do nome se vazia.">
          <Input id={`slug-${item?.id ?? "new"}`} name="slug" defaultValue={item?.slug} />
        </Field>
        {kind === "category" ? (
          <>
            <Field label="Descrição (SEO da página da categoria)" htmlFor={`desc-${item?.id ?? "new"}`} error={fe.description} className="sm:col-span-2">
              <Textarea id={`desc-${item?.id ?? "new"}`} name="description" defaultValue={item?.description ?? ""} maxLength={500} className="min-h-20" />
            </Field>
            <Field label="Ordem de exibição" htmlFor={`ord-${item?.id ?? "new"}`} error={fe.sortOrder}>
              <Input id={`ord-${item?.id ?? "new"}`} name="sortOrder" type="number" min={0} defaultValue={item?.sortOrder ?? 0} />
            </Field>
          </>
        ) : null}
        <label className="flex items-center gap-2.5 self-end pb-3 text-sm">
          <input type="checkbox" name="active" defaultChecked={item?.active ?? true} className="size-4 accent-navy-900" /> Ativa
        </label>
        {!state.ok ? <p className="text-sm text-brand-red-dark sm:col-span-2">{state.error}</p> : null}
        <div className="flex gap-2 sm:col-span-2">
          <Button type="submit" disabled={pending}>{pending ? <LoaderCircle className="size-4 animate-spin" /> : null} Salvar</Button>
          <Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
        </div>
      </form>
    </Card>
  );
}
