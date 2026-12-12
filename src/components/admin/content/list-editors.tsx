"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, ExternalLink, Pencil, Plus, Trash2 } from "lucide-react";
import { saveUnit, deleteUnit, saveBanner, deleteBanner, saveInstagramPost, deleteInstagramPost, toggleInstagramPost } from "@/features/content/actions";
import { Button } from "@/components/ui/button";
import { Badge, Card } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { FormFooter, ImageField, useFormAction } from "./action-form";

const iconBtn = "inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm text-ink-soft hover:bg-surface hover:text-navy-900";
const delBtn = "grid size-9 place-items-center rounded-lg text-ink-soft hover:bg-brand-red-soft hover:text-brand-red-dark";

function ListShell<T extends { id: string }>({ items, empty, newLabel, render, form }: { items: T[]; empty: string; newLabel: string; render: (it: T, edit: () => void) => React.ReactNode; form: (it: T | undefined, close: () => void) => React.ReactNode }) {
  const [editing, setEditing] = useState<string | null>(null);
  const close = () => setEditing(null);
  return (
    <div className="space-y-3">
      {editing === "new" ? form(undefined, close) : <Button onClick={() => setEditing("new")}><Plus className="size-4" /> {newLabel}</Button>}
      <Card className="divide-y divide-line overflow-hidden">
        {items.length === 0 ? <p className="p-8 text-center text-sm text-ink-soft">{empty}</p> : null}
        {items.map((it) => (editing === it.id ? <div key={it.id} className="p-3">{form(it, close)}</div> : <div key={it.id}>{render(it, () => setEditing(it.id))}</div>))}
      </Card>
    </div>
  );
}

// ─── Unidades ────────────────────────────────────────────────────────────────

export type UnitItem = { id: string; name: string; kind: string; address: string | null; district: string | null; city: string; state: string; zipCode: string | null; phone: string | null; hours: string | null; mapUrl: string | null; sortOrder: number };

export function UnitEditor({ items }: { items: UnitItem[] }) {
  const router = useRouter();
  return (
    <ListShell
      items={items}
      empty="Nenhuma unidade cadastrada."
      newLabel="Nova unidade"
      render={(u, edit) => (
        <div className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-navy-900">{u.name} <Badge tone="gray" className="ml-1">{u.kind === "FABRICA" ? "Fábrica" : "Loja"}</Badge></p>
            <p className="text-sm text-ink-soft">{[u.address, u.district, `${u.city}/${u.state}`, u.zipCode].filter(Boolean).join(" · ")}</p>
            {!u.address ? <p className="mt-1 text-xs text-amber-700">Endereço completo ainda não informado.</p> : null}
          </div>
          <div className="flex gap-1">
            <button type="button" onClick={edit} className={iconBtn}><Pencil className="size-4" /> Editar</button>
            <ConfirmButton onConfirm={() => deleteUnit(u.id)} onDone={() => router.refresh()} confirmLabel="Excluir" className={delBtn}><Trash2 className="size-4" aria-label="Excluir" /></ConfirmButton>
          </div>
        </div>
      )}
      form={(u, close) => <UnitForm unit={u} onClose={close} />}
    />
  );
}

function UnitForm({ unit, onClose }: { unit?: UnitItem; onClose: () => void }) {
  const { state, pending, fe, done, formAction } = useFormAction(saveUnit, onClose);
  const k = unit?.id ?? "new";
  return (
    <Card className="p-4 sm:p-5">
      <form action={formAction} className="grid gap-3 sm:grid-cols-6">
        {unit ? <input type="hidden" name="id" value={unit.id} /> : null}
        <Field label="Nome" htmlFor={`n-${k}`} error={fe.name} className="sm:col-span-3"><Input id={`n-${k}`} name="name" defaultValue={unit?.name} required /></Field>
        <Field label="Tipo" htmlFor={`k-${k}`} error={fe.kind} className="sm:col-span-2">
          <Select id={`k-${k}`} name="kind" defaultValue={unit?.kind ?? "LOJA"}><option value="LOJA">Loja</option><option value="FABRICA">Fábrica</option></Select>
        </Field>
        <Field label="Ordem" htmlFor={`o-${k}`} error={fe.sortOrder}><Input id={`o-${k}`} name="sortOrder" type="number" min={0} defaultValue={unit?.sortOrder ?? 0} /></Field>
        <Field label="Endereço (rua e número)" htmlFor={`a-${k}`} error={fe.address} className="sm:col-span-4"><Input id={`a-${k}`} name="address" defaultValue={unit?.address ?? ""} /></Field>
        <Field label="Bairro" htmlFor={`d-${k}`} error={fe.district} className="sm:col-span-2"><Input id={`d-${k}`} name="district" defaultValue={unit?.district ?? ""} /></Field>
        <Field label="Cidade" htmlFor={`c-${k}`} error={fe.city} className="sm:col-span-3"><Input id={`c-${k}`} name="city" defaultValue={unit?.city} required /></Field>
        <Field label="UF" htmlFor={`s-${k}`} error={fe.state}><Input id={`s-${k}`} name="state" defaultValue={unit?.state} maxLength={2} required /></Field>
        <Field label="CEP" htmlFor={`z-${k}`} error={fe.zipCode} className="sm:col-span-2"><Input id={`z-${k}`} name="zipCode" defaultValue={unit?.zipCode ?? ""} /></Field>
        <Field label="Telefone" htmlFor={`p-${k}`} error={fe.phone} className="sm:col-span-2"><Input id={`p-${k}`} name="phone" defaultValue={unit?.phone ?? ""} /></Field>
        <Field label="Horário de funcionamento" htmlFor={`h-${k}`} error={fe.hours} className="sm:col-span-4"><Input id={`h-${k}`} name="hours" defaultValue={unit?.hours ?? ""} placeholder="Seg. a sex., 8h às 18h" /></Field>
        <Field label="Link do Google Maps (opcional)" htmlFor={`m-${k}`} error={fe.mapUrl} className="sm:col-span-6"><Input id={`m-${k}`} name="mapUrl" defaultValue={unit?.mapUrl ?? ""} /></Field>
        <div className="sm:col-span-6"><FormFooter pending={pending} state={state} done={done} label="Salvar"><Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button></FormFooter></div>
      </form>
    </Card>
  );
}

// ─── Banners ─────────────────────────────────────────────────────────────────

export type BannerItem = { id: string; title: string; subtitle: string | null; imageUrl: string; mobileImageUrl: string | null; linkUrl: string | null; linkLabel: string | null; sortOrder: number; active: boolean; startsAt: string | null; endsAt: string | null; live: boolean };

export function BannerEditor({ items }: { items: BannerItem[] }) {
  const router = useRouter();
  return (
    <ListShell
      items={items}
      empty="Nenhum banner cadastrado. Sem banners ativos, a página inicial mostra só o destaque principal."
      newLabel="Novo banner"
      render={(b, edit) => (
        <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
          <div className="relative aspect-[16/7] w-full shrink-0 overflow-hidden rounded-lg bg-surface sm:w-44"><Image src={b.imageUrl} alt="" fill sizes="176px" className="object-cover" /></div>
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-navy-900">{b.title}</p>
            {b.subtitle ? <p className="truncate text-sm text-ink-soft">{b.subtitle}</p> : null}
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {b.live ? <Badge tone="green">No ar</Badge> : b.active ? <Badge tone="amber">Fora do período</Badge> : <Badge tone="gray">Inativo</Badge>}
              {b.startsAt || b.endsAt ? <Badge tone="neutral">{b.startsAt ? b.startsAt.split("-").reverse().join("/") : "…"} até {b.endsAt ? b.endsAt.split("-").reverse().join("/") : "…"}</Badge> : null}
            </div>
          </div>
          <div className="flex gap-1">
            <button type="button" onClick={edit} className={iconBtn}><Pencil className="size-4" /> Editar</button>
            <ConfirmButton onConfirm={() => deleteBanner(b.id)} onDone={() => router.refresh()} confirmLabel="Excluir" className={delBtn}><Trash2 className="size-4" aria-label="Excluir" /></ConfirmButton>
          </div>
        </div>
      )}
      form={(b, close) => <BannerForm banner={b} onClose={close} />}
    />
  );
}

function BannerForm({ banner, onClose }: { banner?: BannerItem; onClose: () => void }) {
  const { state, pending, fe, done, formAction } = useFormAction(saveBanner, onClose);
  const k = banner?.id ?? "new";
  return (
    <Card className="p-4 sm:p-5">
      <form action={formAction} className="grid gap-3 sm:grid-cols-2">
        {banner ? <input type="hidden" name="id" value={banner.id} /> : null}
        <ImageField name="imageUrl" target="banner" label="Imagem (computador)" hint="Proporção 16:7, ex.: 1600 × 700 px." defaultValue={banner?.imageUrl} error={fe.imageUrl} />
        <ImageField name="mobileImageUrl" target="banner" label="Imagem para celular (opcional)" hint="Proporção 4:5, ex.: 1080 × 1350 px." defaultValue={banner?.mobileImageUrl} aspect="aspect-[16/7]" />
        <Field label="Título" htmlFor={`t-${k}`} error={fe.title}><Input id={`t-${k}`} name="title" defaultValue={banner?.title} required maxLength={120} /></Field>
        <Field label="Subtítulo" htmlFor={`st-${k}`} error={fe.subtitle}><Input id={`st-${k}`} name="subtitle" defaultValue={banner?.subtitle ?? ""} maxLength={240} /></Field>
        <Field label="Link do botão" htmlFor={`l-${k}`} error={fe.linkUrl} hint="Ex.: /categorias/bombas-de-direcao"><Input id={`l-${k}`} name="linkUrl" defaultValue={banner?.linkUrl ?? ""} /></Field>
        <Field label="Texto do botão" htmlFor={`ll-${k}`} error={fe.linkLabel}><Input id={`ll-${k}`} name="linkLabel" defaultValue={banner?.linkLabel ?? ""} maxLength={40} placeholder="Ver produtos" /></Field>
        <Field label="Exibir a partir de (opcional)" htmlFor={`sa-${k}`} error={fe.startsAt}><Input id={`sa-${k}`} name="startsAt" type="date" defaultValue={banner?.startsAt ?? ""} /></Field>
        <Field label="Exibir até (opcional)" htmlFor={`ea-${k}`} error={fe.endsAt}><Input id={`ea-${k}`} name="endsAt" type="date" defaultValue={banner?.endsAt ?? ""} /></Field>
        <Field label="Ordem" htmlFor={`so-${k}`} error={fe.sortOrder}><Input id={`so-${k}`} name="sortOrder" type="number" min={0} defaultValue={banner?.sortOrder ?? 0} /></Field>
        <label className="flex items-center gap-2.5 self-end pb-3 text-sm"><input type="checkbox" name="active" defaultChecked={banner?.active ?? true} className="size-4 accent-navy-900" /> Ativo</label>
        <div className="sm:col-span-2"><FormFooter pending={pending} state={state} done={done} label="Salvar"><Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button></FormFooter></div>
      </form>
    </Card>
  );
}

// ─── Instagram ───────────────────────────────────────────────────────────────

export type PostItem = { id: string; source: string; imageUrl: string; caption: string | null; permalink: string; postedAt: string | null; sortOrder: number; visible: boolean };

export function InstagramPostEditor({ items }: { items: PostItem[] }) {
  const router = useRouter();
  return (
    <ListShell
      items={items}
      empty="Nenhum post cadastrado. Adicione posts manualmente ou conecte a API da Meta."
      newLabel="Adicionar post manual"
      render={(p, edit) => (
        <div className="flex items-center gap-3 p-4">
          <div className="relative size-16 shrink-0 overflow-hidden rounded-lg bg-surface"><Image src={p.imageUrl} alt="" fill sizes="64px" className="object-cover" unoptimized={p.source === "API"} /></div>
          <div className="min-w-0 flex-1">
            <p className="line-clamp-2 text-sm text-ink">{p.caption || "Sem legenda"}</p>
            <div className="mt-1 flex flex-wrap gap-1.5">
              <Badge tone={p.source === "API" ? "blue" : "neutral"}>{p.source === "API" ? "Sincronizado" : "Manual"}</Badge>
              {p.visible ? <Badge tone="green">Visível</Badge> : <Badge tone="gray">Oculto</Badge>}
              {p.postedAt ? <Badge tone="neutral">{p.postedAt.split("-").reverse().join("/")}</Badge> : null}
            </div>
          </div>
          <div className="flex flex-wrap justify-end gap-1">
            <a href={p.permalink} target="_blank" rel="noreferrer" className={iconBtn} aria-label="Abrir no Instagram"><ExternalLink className="size-4" /></a>
            <button type="button" onClick={async () => { await toggleInstagramPost(p.id); router.refresh(); }} className={iconBtn} aria-label={p.visible ? "Ocultar" : "Mostrar"}>{p.visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button>
            {p.source === "MANUAL" ? <button type="button" onClick={edit} className={iconBtn} aria-label="Editar"><Pencil className="size-4" /></button> : null}
            <ConfirmButton onConfirm={() => deleteInstagramPost(p.id)} onDone={() => router.refresh()} confirmLabel="Excluir" className={delBtn}><Trash2 className="size-4" aria-label="Excluir" /></ConfirmButton>
          </div>
        </div>
      )}
      form={(p, close) => <PostForm post={p} onClose={close} />}
    />
  );
}

function PostForm({ post, onClose }: { post?: PostItem; onClose: () => void }) {
  const { state, pending, fe, done, formAction } = useFormAction(saveInstagramPost, onClose);
  const k = post?.id ?? "new";
  return (
    <Card className="p-4 sm:p-5">
      <form action={formAction} className="grid gap-3 sm:grid-cols-[200px_1fr]">
        {post ? <input type="hidden" name="id" value={post.id} /> : null}
        <ImageField name="imageUrl" target="instagram" label="Imagem" defaultValue={post?.imageUrl} error={fe.imageUrl} aspect="aspect-square" />
        <div className="grid gap-3">
          <Field label="Link do post" htmlFor={`pl-${k}`} error={fe.permalink}><Input id={`pl-${k}`} name="permalink" defaultValue={post?.permalink} placeholder="https://www.instagram.com/p/..." required /></Field>
          <Field label="Legenda (opcional)" htmlFor={`cp-${k}`} error={fe.caption}><Textarea id={`cp-${k}`} name="caption" defaultValue={post?.caption ?? ""} maxLength={2200} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Data do post" htmlFor={`pd-${k}`} error={fe.postedAt}><Input id={`pd-${k}`} name="postedAt" type="date" defaultValue={post?.postedAt ?? ""} /></Field>
            <Field label="Ordem" htmlFor={`po-${k}`} error={fe.sortOrder}><Input id={`po-${k}`} name="sortOrder" type="number" min={0} defaultValue={post?.sortOrder ?? 0} /></Field>
          </div>
          <label className="flex items-center gap-2.5 text-sm"><input type="checkbox" name="visible" defaultChecked={post?.visible ?? true} className="size-4 accent-navy-900" /> Visível no site</label>
        </div>
        <div className="sm:col-span-2"><FormFooter pending={pending} state={state} done={done} label="Salvar"><Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button></FormFooter></div>
      </form>
    </Card>
  );
}
