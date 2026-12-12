"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/server/db";
import { requirePermission } from "@/server/permissions";
import { audit } from "@/server/audit";
import { deleteImage } from "@/server/storage";
import { slugify } from "@/lib/utils";
import { zodFieldErrors, type ActionResult } from "@/lib/action-result";
import { Prisma } from "@/generated/prisma/client";
import { brandSchema, categorySchema, parsePriceToCents, productSchema } from "./schemas";

function revalidateCatalog() {
  // Site público inteiro (home, catálogo, categorias, produtos) + painel
  revalidatePath("/", "layout");
}

function bool(v: FormDataEntryValue | null) {
  return v === "on" || v === "true" || v === "1";
}

function uniqueError(e: unknown): string | null {
  if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
    const target = String((e.meta as { target?: unknown })?.target ?? "");
    if (target.includes("code")) return "code";
    if (target.includes("slug")) return "slug";
    return "unique";
  }
  return null;
}

// ───────────────────────────── Produtos ─────────────────────────────

function readProductForm(formData: FormData) {
  const priceOnRequest = bool(formData.get("priceOnRequest"));
  const price = priceOnRequest ? null : parsePriceToCents(formData.get("price"));
  let applications: unknown = [];
  try {
    applications = JSON.parse(String(formData.get("applications") ?? "[]"));
  } catch {
    applications = [];
  }
  return {
    priceInvalid: Number.isNaN(price) || (!priceOnRequest && price === null),
    data: {
      name: String(formData.get("name") ?? ""),
      code: String(formData.get("code") ?? ""),
      slug: String(formData.get("slug") ?? ""),
      categoryId: String(formData.get("categoryId") ?? ""),
      brandId: String(formData.get("brandId") ?? ""),
      condition: String(formData.get("condition") ?? "NOVO"),
      warranty: String(formData.get("warranty") ?? ""),
      priceCents: Number.isNaN(price) ? null : price,
      shortDescription: String(formData.get("shortDescription") ?? ""),
      description: String(formData.get("description") ?? ""),
      active: bool(formData.get("active")),
      featured: bool(formData.get("featured")),
      seoTitle: String(formData.get("seoTitle") ?? ""),
      seoDescription: String(formData.get("seoDescription") ?? ""),
      applications,
    },
  };
}

export async function saveProduct(_prev: ActionResult<{ id: string }>, formData: FormData): Promise<ActionResult<{ id: string }>> {
  const user = await requirePermission("catalog.manage");
  const id = String(formData.get("id") ?? "") || null;
  const { data, priceInvalid } = readProductForm(formData);

  if (priceInvalid) {
    return { ok: false, error: "Revise os campos destacados.", fieldErrors: { price: "Informe um preço válido ou marque “preço sob consulta”." } };
  }
  const parsed = productSchema.safeParse(data);
  if (!parsed.success) return { ok: false, error: "Revise os campos destacados.", fieldErrors: zodFieldErrors(parsed.error) };
  const input = parsed.data;
  const slug = input.slug || slugify(`${input.name}-${input.code}`);

  const fields = {
    name: input.name,
    code: input.code,
    slug,
    categoryId: input.categoryId,
    brandId: input.brandId ?? null,
    condition: input.condition,
    warranty: input.warranty ?? null,
    priceCents: input.priceCents,
    shortDescription: input.shortDescription ?? null,
    description: input.description ?? null,
    active: input.active,
    featured: input.featured,
    seoTitle: input.seoTitle ?? null,
    seoDescription: input.seoDescription ?? null,
  };
  const apps = input.applications.map((a) => ({
    make: a.make,
    model: a.model,
    yearFrom: a.yearFrom ?? null,
    yearTo: a.yearTo ?? null,
    engine: a.engine ?? null,
    notes: a.notes ?? null,
  }));

  let savedId: string;
  try {
    if (id) {
      const before = await db.product.findUnique({ where: { id }, include: { applications: true } });
      if (!before) return { ok: false, error: "Produto não encontrado." };
      await db.$transaction([
        db.vehicleApplication.deleteMany({ where: { productId: id } }),
        db.product.update({ where: { id }, data: { ...fields, isDemo: before.isDemo, applications: { create: apps } } }),
      ]);
      savedId = id;
      await audit({
        userId: user.id,
        action: "product.update",
        entity: "Product",
        entityId: id,
        before: { ...pick(before), applications: before.applications.length },
        after: { ...fields, applications: apps.length },
      });
    } else {
      const created = await db.product.create({ data: { ...fields, applications: { create: apps } } });
      savedId = created.id;
      await audit({ userId: user.id, action: "product.create", entity: "Product", entityId: created.id, after: fields });
    }
  } catch (e) {
    const u = uniqueError(e);
    if (u === "code") return { ok: false, error: "Já existe um produto com este código.", fieldErrors: { code: "Código já cadastrado" } };
    if (u === "slug") return { ok: false, error: "Já existe um produto com esta URL.", fieldErrors: { slug: "URL já usada por outro produto" } };
    throw e;
  }

  revalidateCatalog();
  if (!id) redirect(`/admin/produtos/${savedId}?criado=1`);
  return { ok: true, message: "Produto salvo.", data: { id: savedId } };
}

function pick(p: { name: string; code: string; priceCents: number | null; active: boolean; featured: boolean; categoryId: string }) {
  return { name: p.name, code: p.code, priceCents: p.priceCents, active: p.active, featured: p.featured, categoryId: p.categoryId };
}

export async function toggleProduct(id: string, field: "active" | "featured"): Promise<ActionResult> {
  const user = await requirePermission("catalog.manage");
  const product = await db.product.findUnique({ where: { id } });
  if (!product) return { ok: false, error: "Produto não encontrado." };
  const value = !product[field];
  await db.product.update({ where: { id }, data: { [field]: value } });
  await audit({ userId: user.id, action: `product.${field}`, entity: "Product", entityId: id, before: { [field]: !value }, after: { [field]: value } });
  revalidateCatalog();
  return { ok: true };
}

export async function deleteProduct(id: string): Promise<ActionResult> {
  const user = await requirePermission("catalog.manage");
  const product = await db.product.findUnique({ where: { id }, include: { images: true } });
  if (!product) return { ok: false, error: "Produto não encontrado." };
  // Itens de pedidos mantêm nome, código e preço copiados, então o histórico não se perde.
  await db.product.delete({ where: { id } });
  await Promise.all(product.images.map((img) => deleteImage(img.url)));
  await audit({ userId: user.id, action: "product.delete", entity: "Product", entityId: id, before: pick(product) });
  revalidateCatalog();
  return { ok: true, message: "Produto excluído." };
}

export async function deleteDemoProducts(): Promise<ActionResult> {
  const user = await requirePermission("catalog.manage");
  const demos = await db.product.findMany({ where: { isDemo: true }, include: { images: true } });
  await db.product.deleteMany({ where: { isDemo: true } });
  await Promise.all(demos.flatMap((p) => p.images.map((i) => deleteImage(i.url))));
  await db.brand.deleteMany({ where: { slug: "marca-exemplo", products: { none: {} } } });
  await audit({ userId: user.id, action: "product.deleteDemo", entity: "Product", after: { count: demos.length } });
  revalidateCatalog();
  return { ok: true, message: `${demos.length} produto(s) de exemplo excluído(s).` };
}

// ───────────────────────────── Imagens ─────────────────────────────

export async function reorderImages(productId: string, orderedIds: string[]): Promise<ActionResult> {
  await requirePermission("catalog.manage");
  const ids = z.array(z.string()).max(50).parse(orderedIds);
  const images = await db.productImage.findMany({ where: { productId }, select: { id: true } });
  const valid = new Set(images.map((i) => i.id));
  if (ids.some((i) => !valid.has(i))) return { ok: false, error: "Imagens inválidas." };
  await db.$transaction(ids.map((id, i) => db.productImage.update({ where: { id }, data: { sortOrder: i } })));
  revalidateCatalog();
  return { ok: true };
}

export async function updateImageAlt(imageId: string, alt: string): Promise<ActionResult> {
  await requirePermission("catalog.manage");
  await db.productImage.update({ where: { id: imageId }, data: { alt: alt.trim().slice(0, 200) || null } });
  revalidateCatalog();
  return { ok: true };
}

export async function deleteProductImage(imageId: string): Promise<ActionResult> {
  const user = await requirePermission("catalog.manage");
  const img = await db.productImage.findUnique({ where: { id: imageId } });
  if (!img) return { ok: false, error: "Imagem não encontrada." };
  await db.productImage.delete({ where: { id: imageId } });
  await deleteImage(img.url);
  await audit({ userId: user.id, action: "product.image.delete", entity: "Product", entityId: img.productId, before: { url: img.url } });
  revalidateCatalog();
  return { ok: true };
}

// ───────────────────────────── Categorias ─────────────────────────────

export async function saveCategory(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const user = await requirePermission("catalog.manage");
  const id = String(formData.get("id") ?? "") || null;
  const parsed = categorySchema.safeParse({
    name: formData.get("name"),
    slug: formData.get("slug") ?? "",
    description: formData.get("description") ?? "",
    sortOrder: formData.get("sortOrder") || 0,
    active: bool(formData.get("active")),
  });
  if (!parsed.success) return { ok: false, error: "Revise os campos.", fieldErrors: zodFieldErrors(parsed.error) };
  const data = { ...parsed.data, slug: parsed.data.slug || slugify(parsed.data.name), description: parsed.data.description ?? null };
  try {
    const saved = id ? await db.category.update({ where: { id }, data }) : await db.category.create({ data });
    await audit({ userId: user.id, action: id ? "category.update" : "category.create", entity: "Category", entityId: saved.id, after: data });
  } catch (e) {
    if (uniqueError(e)) return { ok: false, error: "Já existe uma categoria com esta URL.", fieldErrors: { slug: "URL já usada" } };
    throw e;
  }
  revalidateCatalog();
  return { ok: true, message: "Categoria salva." };
}

export async function deleteCategory(id: string): Promise<ActionResult> {
  const user = await requirePermission("catalog.manage");
  const count = await db.product.count({ where: { categoryId: id } });
  if (count > 0) return { ok: false, error: `Esta categoria tem ${count} produto(s). Mova-os antes de excluir ou desative a categoria.` };
  const cat = await db.category.delete({ where: { id } });
  if (cat.imageUrl) await deleteImage(cat.imageUrl);
  await audit({ userId: user.id, action: "category.delete", entity: "Category", entityId: id, before: { name: cat.name } });
  revalidateCatalog();
  return { ok: true };
}

export async function removeCategoryImage(id: string): Promise<ActionResult> {
  await requirePermission("catalog.manage");
  const cat = await db.category.findUnique({ where: { id } });
  if (cat?.imageUrl) await deleteImage(cat.imageUrl);
  await db.category.update({ where: { id }, data: { imageUrl: null } });
  revalidateCatalog();
  return { ok: true };
}

// ───────────────────────────── Marcas ─────────────────────────────

export async function saveBrand(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const user = await requirePermission("catalog.manage");
  const id = String(formData.get("id") ?? "") || null;
  const parsed = brandSchema.safeParse({
    name: formData.get("name"),
    slug: formData.get("slug") ?? "",
    active: bool(formData.get("active")),
  });
  if (!parsed.success) return { ok: false, error: "Revise os campos.", fieldErrors: zodFieldErrors(parsed.error) };
  const data = { ...parsed.data, slug: parsed.data.slug || slugify(parsed.data.name) };
  try {
    const saved = id ? await db.brand.update({ where: { id }, data }) : await db.brand.create({ data });
    await audit({ userId: user.id, action: id ? "brand.update" : "brand.create", entity: "Brand", entityId: saved.id, after: data });
  } catch (e) {
    if (uniqueError(e)) return { ok: false, error: "Já existe uma marca com esta URL.", fieldErrors: { slug: "URL já usada" } };
    throw e;
  }
  revalidateCatalog();
  return { ok: true, message: "Marca salva." };
}

export async function deleteBrand(id: string): Promise<ActionResult> {
  const user = await requirePermission("catalog.manage");
  const brand = await db.brand.delete({ where: { id } }); // produtos ficam sem marca (onDelete: SetNull)
  if (brand.logoUrl) await deleteImage(brand.logoUrl);
  await audit({ userId: user.id, action: "brand.delete", entity: "Brand", entityId: id, before: { name: brand.name } });
  revalidateCatalog();
  return { ok: true };
}
