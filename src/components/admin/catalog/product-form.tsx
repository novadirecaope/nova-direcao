"use client";

import { formDataOf } from "@/components/admin/content/action-form";
import { startTransition, useActionState, useState } from "react";
import { LoaderCircle, Plus, Trash2, CheckCircle2 } from "lucide-react";
import { saveProduct } from "@/features/catalog/actions";
import type { ActionResult } from "@/lib/action-result";
import { slugify } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/form";

type App = { make: string; model: string; yearFrom: string; yearTo: string; engine: string; notes: string };

export type ProductFormValues = {
  id?: string;
  name: string;
  code: string;
  slug: string;
  categoryId: string;
  brandId: string;
  condition: string;
  warranty: string;
  price: string;
  priceOnRequest: boolean;
  shortDescription: string;
  description: string;
  active: boolean;
  featured: boolean;
  seoTitle: string;
  seoDescription: string;
  applications: App[];
};

const emptyApp: App = { make: "", model: "", yearFrom: "", yearTo: "", engine: "", notes: "" };

export function ProductForm({
  initial,
  categories,
  brands,
}: {
  initial: ProductFormValues;
  categories: { id: string; name: string }[];
  brands: { id: string; name: string }[];
}) {
  const [state, action, pending] = useActionState<ActionResult<{ id: string }>, FormData>(saveProduct, { ok: true });
  const [apps, setApps] = useState<App[]>(initial.applications);
  const [priceOnRequest, setPriceOnRequest] = useState(initial.priceOnRequest);
  const [name, setName] = useState(initial.name);
  const [code, setCode] = useState(initial.code);
  const [slug, setSlug] = useState(initial.slug);
  const fe = state.ok ? {} : (state.fieldErrors ?? {});

  const appsJson = JSON.stringify(
    apps
      .filter((a) => a.make.trim() || a.model.trim())
      .map((a) => ({ ...a, yearFrom: a.yearFrom ? Number(a.yearFrom) : null, yearTo: a.yearTo ? Number(a.yearTo) : null })),
  );

  return (
    <form onSubmit={(e) => { e.preventDefault(); const fd = formDataOf(e); startTransition(() => action(fd)); }} className="grid gap-5 xl:grid-cols-[1fr_340px]">
      {initial.id ? <input type="hidden" name="id" value={initial.id} /> : null}
      <input type="hidden" name="applications" value={appsJson} />

      <div className="space-y-5">
        <Card className="space-y-4 p-5 sm:p-6">
          <h2 className="font-sans text-base font-semibold">Informações principais</h2>
          <Field label="Nome do produto" htmlFor="name" error={fe.name}>
            <Input id="name" name="name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={160} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Código / referência" htmlFor="code" error={fe.code}>
              <Input id="code" name="code" value={code} onChange={(e) => setCode(e.target.value)} required maxLength={60} />
            </Field>
            <Field label="URL do produto" htmlFor="slug" error={fe.slug} hint={`/produtos/${slug || slugify(`${name}-${code}`) || "..."}`}>
              <Input id="slug" name="slug" value={slug} onChange={(e) => setSlug(slugify(e.target.value))} placeholder="gerada automaticamente" />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Categoria" htmlFor="categoryId" error={fe.categoryId}>
              <Select id="categoryId" name="categoryId" defaultValue={initial.categoryId} required>
                <option value="">Escolha...</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
            </Field>
            <Field label="Marca" htmlFor="brandId" error={fe.brandId}>
              <Select id="brandId" name="brandId" defaultValue={initial.brandId}>
                <option value="">Sem marca</option>
                {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </Select>
            </Field>
            <Field label="Condição" htmlFor="condition" error={fe.condition}>
              <Select id="condition" name="condition" defaultValue={initial.condition}>
                <option value="NOVO">Novo</option>
                <option value="REMANUFATURADO">Remanufaturado</option>
                <option value="USADO">Usado</option>
              </Select>
            </Field>
          </div>
          <Field label="Resumo (aparece no card e no topo da página)" htmlFor="shortDescription" error={fe.shortDescription}>
            <Textarea id="shortDescription" name="shortDescription" defaultValue={initial.shortDescription} maxLength={300} className="min-h-20" />
          </Field>
          <Field label="Descrição completa" htmlFor="description" error={fe.description} hint="Quebras de linha são mantidas no site.">
            <Textarea id="description" name="description" defaultValue={initial.description} maxLength={10000} className="min-h-40" />
          </Field>
          <Field label="Garantia" htmlFor="warranty" error={fe.warranty}>
            <Input id="warranty" name="warranty" defaultValue={initial.warranty} maxLength={300} placeholder="Ex.: 6 meses contra defeitos de fabricação" />
          </Field>
        </Card>

        <Card className="p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="font-sans text-base font-semibold">Aplicação e compatibilidade veicular</h2>
              <p className="text-xs text-ink-soft">Usado na busca por veículo e na página do produto.</p>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={() => setApps((a) => [...a, { ...emptyApp }])}>
              <Plus className="size-4" /> Adicionar
            </Button>
          </div>
          {apps.length === 0 ? (
            <p className="rounded-lg bg-surface p-4 text-center text-sm text-ink-soft">Nenhuma aplicação cadastrada.</p>
          ) : (
            <div className="space-y-3">
              {apps.map((a, i) => {
                const set = (k: keyof App) => (e: React.ChangeEvent<HTMLInputElement>) =>
                  setApps((all) => all.map((x, j) => (j === i ? { ...x, [k]: e.target.value } : x)));
                const err = (k: string) => fe[`applications.${i}.${k}`];
                return (
                  <div key={i} className="grid grid-cols-2 gap-2 rounded-xl border border-line p-3 sm:grid-cols-[1fr_1fr_90px_90px_1fr_auto]">
                    <div><Input aria-label="Montadora" placeholder="Montadora" value={a.make} onChange={set("make")} />{err("make") ? <p className="mt-1 text-xs text-brand-red-dark">{err("make")}</p> : null}</div>
                    <div><Input aria-label="Modelo" placeholder="Modelo" value={a.model} onChange={set("model")} />{err("model") ? <p className="mt-1 text-xs text-brand-red-dark">{err("model")}</p> : null}</div>
                    <Input aria-label="Ano inicial" placeholder="De" inputMode="numeric" value={a.yearFrom} onChange={set("yearFrom")} />
                    <div><Input aria-label="Ano final" placeholder="Até" inputMode="numeric" value={a.yearTo} onChange={set("yearTo")} />{err("yearTo") ? <p className="mt-1 text-xs text-brand-red-dark">{err("yearTo")}</p> : null}</div>
                    <Input aria-label="Motor / observação" placeholder="Motor (opcional)" value={a.engine} onChange={set("engine")} />
                    <button type="button" onClick={() => setApps((all) => all.filter((_, j) => j !== i))} className="grid size-11 place-items-center rounded-lg text-ink-soft hover:bg-brand-red-soft hover:text-brand-red-dark" aria-label="Remover aplicação">
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card className="space-y-4 p-5 sm:p-6">
          <h2 className="font-sans text-base font-semibold">SEO (opcional)</h2>
          <Field label="Título para o Google" htmlFor="seoTitle" error={fe.seoTitle} hint="Até 70 caracteres. Se vazio, usa o nome do produto.">
            <Input id="seoTitle" name="seoTitle" defaultValue={initial.seoTitle} maxLength={70} />
          </Field>
          <Field label="Descrição para o Google" htmlFor="seoDescription" error={fe.seoDescription} hint="Até 170 caracteres. Se vazio, usa o resumo.">
            <Textarea id="seoDescription" name="seoDescription" defaultValue={initial.seoDescription} maxLength={170} className="min-h-20" />
          </Field>
        </Card>
      </div>

      <div className="space-y-5 xl:sticky xl:top-6 xl:self-start">
        <Card className="space-y-4 p-5 sm:p-6">
          <h2 className="font-sans text-base font-semibold">Preço</h2>
          <Field label="Preço (R$)" htmlFor="price" error={fe.price ?? fe.priceCents}>
            <Input id="price" name="price" defaultValue={initial.price} inputMode="decimal" placeholder="0,00" disabled={priceOnRequest} />
          </Field>
          <label className="flex items-center gap-2.5 text-sm">
            <input type="checkbox" name="priceOnRequest" checked={priceOnRequest} onChange={(e) => setPriceOnRequest(e.target.checked)} className="size-4 accent-navy-900" />
            Preço sob consulta
          </label>
        </Card>
        <Card className="space-y-3 p-5 sm:p-6">
          <h2 className="font-sans text-base font-semibold">Visibilidade</h2>
          <label className="flex items-start gap-2.5 text-sm">
            <input type="checkbox" name="active" defaultChecked={initial.active} className="mt-0.5 size-4 accent-navy-900" />
            <span><strong className="block font-medium">Ativo</strong><span className="text-ink-soft">Aparece no site e pode ser pedido.</span></span>
          </label>
          <label className="flex items-start gap-2.5 text-sm">
            <input type="checkbox" name="featured" defaultChecked={initial.featured} className="mt-0.5 size-4 accent-navy-900" />
            <span><strong className="block font-medium">Destaque na Home</strong><span className="text-ink-soft">Entra na seção “Produtos em destaque”.</span></span>
          </label>
        </Card>
        <div className="space-y-3">
          {!state.ok ? <p role="alert" className="rounded-lg bg-brand-red-soft px-3 py-2 text-sm text-brand-red-dark">{state.error}</p> : null}
          {state.ok && state.message ? <p role="status" className="flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700"><CheckCircle2 className="size-4" />{state.message}</p> : null}
          <Button type="submit" size="lg" className="w-full" disabled={pending}>
            {pending ? <LoaderCircle className="size-4 animate-spin" /> : null}
            {initial.id ? "Salvar alterações" : "Cadastrar e adicionar fotos"}
          </Button>
        </div>
      </div>
    </form>
  );
}
