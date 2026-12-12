"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/server/db";
import { requirePermission } from "@/server/permissions";
import { audit } from "@/server/audit";
import { deleteImage } from "@/server/storage";
import { zodFieldErrors, type ActionResult } from "@/lib/action-result";
import { onlyDigits } from "@/lib/utils";
import { getSetting, settingSchemas, type SettingKey } from "./settings";

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const bool = (fd: FormData, k: string) => fd.get(k) === "on" || fd.get(k) === "true";
const revalidateSite = () => revalidatePath("/", "layout");

async function saveSetting<K extends SettingKey>(key: K, raw: unknown, userId: string): Promise<ActionResult> {
  const parsed = settingSchemas[key].safeParse(raw);
  if (!parsed.success) return { ok: false, error: "Revise os campos destacados.", fieldErrors: zodFieldErrors(parsed.error) };
  const before = await getSetting(key);
  await db.siteSetting.upsert({ where: { key }, create: { key, value: parsed.data as object }, update: { value: parsed.data as object } });
  await audit({ userId, action: "settings.update", entity: "SiteSetting", entityId: key, before, after: parsed.data });
  revalidateSite();
  return { ok: true, message: "Alterações salvas e publicadas no site." };
}

// ─── Configurações de conteúdo ────────────────────────────────────────────────

export async function saveContactSettings(_p: ActionResult, fd: FormData): Promise<ActionResult> {
  const user = await requirePermission("content.manage");
  const handle = str(fd, "instagramHandle").replace(/^@/, "");
  return saveSetting(
    "contact",
    {
      whatsapp: onlyDigits(str(fd, "whatsapp")),
      whatsappDisplay: str(fd, "whatsappDisplay"),
      email: str(fd, "email"),
      instagramUrl: str(fd, "instagramUrl"),
      instagramHandle: handle,
      siteUrl: str(fd, "siteUrl"),
    },
    user.id,
  );
}

export async function saveHomeSettings(_p: ActionResult, fd: FormData): Promise<ActionResult> {
  const user = await requirePermission("content.manage");
  const current = await getSetting("home");
  return saveSetting(
    "home",
    {
      heroTitle: str(fd, "heroTitle"),
      heroSubtitle: str(fd, "heroSubtitle"),
      heroImageUrl: current.heroImageUrl,
      highlights: [0, 1, 2].map((i) => ({ title: str(fd, `h${i}title`), text: str(fd, `h${i}text`) })),
      aboutTitle: str(fd, "aboutTitle"),
      aboutText: str(fd, "aboutText"),
      ctaTitle: str(fd, "ctaTitle"),
      ctaText: str(fd, "ctaText"),
    },
    user.id,
  );
}

export async function saveInstagramProfile(_p: ActionResult, fd: FormData): Promise<ActionResult> {
  const user = await requirePermission("content.manage");
  return saveSetting("instagram", { profileName: str(fd, "profileName"), bio: str(fd, "bio") }, user.id);
}

export async function saveAnalyticsSettings(_p: ActionResult, fd: FormData): Promise<ActionResult> {
  const user = await requirePermission("settings.manage");
  return saveSetting("analytics", { abandonmentHours: Number(str(fd, "abandonmentHours")) }, user.id);
}

// ─── Páginas institucionais ──────────────────────────────────────────────────

const pageSchema = z.object({
  title: z.string().min(3, "Informe o título").max(120),
  body: z.string().min(10, "O texto está muito curto").max(50_000),
  needsValidation: z.boolean(),
  published: z.boolean(),
});

export async function saveContentPage(_p: ActionResult, fd: FormData): Promise<ActionResult> {
  const user = await requirePermission("content.manage");
  const slug = str(fd, "slug");
  const page = await db.contentPage.findUnique({ where: { slug } });
  if (!page) return { ok: false, error: "Página não encontrada." };
  const parsed = pageSchema.safeParse({ title: str(fd, "title"), body: String(fd.get("body") ?? ""), needsValidation: bool(fd, "needsValidation"), published: bool(fd, "published") });
  if (!parsed.success) return { ok: false, error: "Revise os campos.", fieldErrors: zodFieldErrors(parsed.error) };
  await db.contentPage.update({ where: { slug }, data: parsed.data });
  await audit({ userId: user.id, action: "page.update", entity: "ContentPage", entityId: slug, before: { title: page.title, published: page.published, needsValidation: page.needsValidation }, after: { title: parsed.data.title, published: parsed.data.published, needsValidation: parsed.data.needsValidation } });
  revalidateSite();
  return { ok: true, message: "Página salva." };
}

// ─── Unidades ────────────────────────────────────────────────────────────────

const unitSchema = z.object({
  name: z.string().min(2, "Informe o nome").max(80),
  kind: z.enum(["FABRICA", "LOJA"]),
  address: z.string().max(200),
  district: z.string().max(80),
  city: z.string().min(2, "Informe a cidade").max(80),
  state: z.string().length(2, "UF com 2 letras"),
  zipCode: z.string().max(9),
  phone: z.string().max(40),
  hours: z.string().max(200),
  mapUrl: z.string().url("Link inválido").or(z.literal("")),
  sortOrder: z.coerce.number().int().min(0).max(999),
});

export async function saveUnit(_p: ActionResult, fd: FormData): Promise<ActionResult> {
  const user = await requirePermission("content.manage");
  const id = str(fd, "id") || null;
  const parsed = unitSchema.safeParse({
    name: str(fd, "name"), kind: str(fd, "kind"), address: str(fd, "address"), district: str(fd, "district"),
    city: str(fd, "city"), state: str(fd, "state").toUpperCase(), zipCode: str(fd, "zipCode"), phone: str(fd, "phone"),
    hours: str(fd, "hours"), mapUrl: str(fd, "mapUrl"), sortOrder: str(fd, "sortOrder") || 0,
  });
  if (!parsed.success) return { ok: false, error: "Revise os campos.", fieldErrors: zodFieldErrors(parsed.error) };
  const d = parsed.data;
  const data = { ...d, address: d.address || null, district: d.district || null, zipCode: d.zipCode || null, phone: d.phone || null, hours: d.hours || null, mapUrl: d.mapUrl || null };
  const saved = id ? await db.unit.update({ where: { id }, data }) : await db.unit.create({ data });
  await audit({ userId: user.id, action: id ? "unit.update" : "unit.create", entity: "Unit", entityId: saved.id, after: data });
  revalidateSite();
  return { ok: true, message: "Unidade salva." };
}

export async function deleteUnit(id: string): Promise<ActionResult> {
  const user = await requirePermission("content.manage");
  const u = await db.unit.delete({ where: { id } });
  await audit({ userId: user.id, action: "unit.delete", entity: "Unit", entityId: id, before: { name: u.name, city: u.city } });
  revalidateSite();
  return { ok: true };
}

// ─── Banners ─────────────────────────────────────────────────────────────────

const bannerSchema = z.object({
  title: z.string().min(2, "Informe o título").max(120),
  subtitle: z.string().max(240),
  imageUrl: z.string().min(1, "Envie a imagem do banner"),
  mobileImageUrl: z.string(),
  linkUrl: z.string().max(300).refine((v) => !v || v.startsWith("/") || /^https?:\/\//.test(v), "Use um caminho do site (/produtos) ou um link completo"),
  linkLabel: z.string().max(40),
  sortOrder: z.coerce.number().int().min(0).max(999),
  active: z.boolean(),
  startsAt: z.string(),
  endsAt: z.string(),
});

export async function saveBanner(_p: ActionResult, fd: FormData): Promise<ActionResult> {
  const user = await requirePermission("content.manage");
  const id = str(fd, "id") || null;
  const parsed = bannerSchema.safeParse({
    title: str(fd, "title"), subtitle: str(fd, "subtitle"), imageUrl: str(fd, "imageUrl"), mobileImageUrl: str(fd, "mobileImageUrl"),
    linkUrl: str(fd, "linkUrl"), linkLabel: str(fd, "linkLabel"), sortOrder: str(fd, "sortOrder") || 0, active: bool(fd, "active"),
    startsAt: str(fd, "startsAt"), endsAt: str(fd, "endsAt"),
  });
  if (!parsed.success) return { ok: false, error: "Revise os campos.", fieldErrors: zodFieldErrors(parsed.error) };
  const d = parsed.data;
  const toDate = (v: string) => (v ? new Date(`${v}T00:00:00-03:00`) : null);
  const data = {
    title: d.title, subtitle: d.subtitle || null, imageUrl: d.imageUrl, mobileImageUrl: d.mobileImageUrl || null,
    linkUrl: d.linkUrl || null, linkLabel: d.linkLabel || null, sortOrder: d.sortOrder, active: d.active,
    startsAt: toDate(d.startsAt), endsAt: d.endsAt ? new Date(`${d.endsAt}T23:59:59-03:00`) : null,
  };
  if (data.startsAt && data.endsAt && data.endsAt < data.startsAt) return { ok: false, error: "A data final é anterior à inicial.", fieldErrors: { endsAt: "Data inválida" } };
  const saved = id ? await db.banner.update({ where: { id }, data }) : await db.banner.create({ data });
  await audit({ userId: user.id, action: id ? "banner.update" : "banner.create", entity: "Banner", entityId: saved.id, after: data });
  revalidateSite();
  return { ok: true, message: "Banner salvo." };
}

export async function deleteBanner(id: string): Promise<ActionResult> {
  const user = await requirePermission("content.manage");
  const b = await db.banner.delete({ where: { id } });
  await Promise.all([deleteImage(b.imageUrl), b.mobileImageUrl ? deleteImage(b.mobileImageUrl) : null]);
  await audit({ userId: user.id, action: "banner.delete", entity: "Banner", entityId: id, before: { title: b.title } });
  revalidateSite();
  return { ok: true };
}

// ─── Instagram (posts manuais e visibilidade) ────────────────────────────────

const postSchema = z.object({
  imageUrl: z.string().min(1, "Envie a imagem do post"),
  permalink: z.string().url("Cole o link do post no Instagram").refine((v) => /instagram\.com\//.test(v), "O link deve ser do Instagram"),
  caption: z.string().max(2200),
  postedAt: z.string(),
  sortOrder: z.coerce.number().int().min(0).max(999),
  visible: z.boolean(),
});

export async function saveInstagramPost(_p: ActionResult, fd: FormData): Promise<ActionResult> {
  const user = await requirePermission("content.manage");
  const id = str(fd, "id") || null;
  const parsed = postSchema.safeParse({ imageUrl: str(fd, "imageUrl"), permalink: str(fd, "permalink"), caption: str(fd, "caption"), postedAt: str(fd, "postedAt"), sortOrder: str(fd, "sortOrder") || 0, visible: bool(fd, "visible") });
  if (!parsed.success) return { ok: false, error: "Revise os campos.", fieldErrors: zodFieldErrors(parsed.error) };
  const d = parsed.data;
  const data = { imageUrl: d.imageUrl, permalink: d.permalink, caption: d.caption || null, postedAt: d.postedAt ? new Date(`${d.postedAt}T12:00:00-03:00`) : null, sortOrder: d.sortOrder, visible: d.visible };
  const saved = id ? await db.instagramPost.update({ where: { id }, data }) : await db.instagramPost.create({ data: { ...data, source: "MANUAL" } });
  await audit({ userId: user.id, action: id ? "instagram.update" : "instagram.create", entity: "InstagramPost", entityId: saved.id, after: data });
  revalidateSite();
  return { ok: true, message: "Post salvo." };
}

export async function toggleInstagramPost(id: string): Promise<ActionResult> {
  const user = await requirePermission("content.manage");
  const p = await db.instagramPost.findUnique({ where: { id } });
  if (!p) return { ok: false, error: "Post não encontrado." };
  await db.instagramPost.update({ where: { id }, data: { visible: !p.visible } });
  await audit({ userId: user.id, action: "instagram.toggle", entity: "InstagramPost", entityId: id, after: { visible: !p.visible } });
  revalidateSite();
  return { ok: true };
}

export async function deleteInstagramPost(id: string): Promise<ActionResult> {
  const user = await requirePermission("content.manage");
  const p = await db.instagramPost.delete({ where: { id } });
  if (p.source === "MANUAL") await deleteImage(p.imageUrl);
  await audit({ userId: user.id, action: "instagram.delete", entity: "InstagramPost", entityId: id, before: { permalink: p.permalink } });
  revalidateSite();
  return { ok: true };
}
