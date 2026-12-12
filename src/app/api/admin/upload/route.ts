import { NextResponse, type NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { auth } from "@/server/auth";
import { can } from "@/server/permissions";
import { db } from "@/server/db";
import { saveImage, UploadError } from "@/server/storage";
import { audit } from "@/server/audit";

/**
 * Upload de imagens do painel.
 * form-data: file, target = product | category | brand | banner | instagram | content, id (quando aplicável)
 */
export async function POST(req: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() });
  const role = (session?.user as { role?: string } | undefined)?.role;
  if (!session || session.user.active === false) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const form = await req.formData();
  const file = form.get("file");
  const target = String(form.get("target") ?? "");
  const id = String(form.get("id") ?? "");
  if (!(file instanceof File)) return NextResponse.json({ error: "Arquivo ausente" }, { status: 400 });

  const needs = ["product", "category", "brand"].includes(target) ? "catalog.manage" : "content.manage";
  if (!can(role, needs)) return NextResponse.json({ error: "Sem permissão" }, { status: 403 });

  try {
    if (target === "product") {
      const product = await db.product.findUnique({ where: { id }, select: { id: true, name: true, _count: { select: { images: true } } } });
      if (!product) return NextResponse.json({ error: "Produto não encontrado" }, { status: 404 });
      if (product._count.images >= 20) return NextResponse.json({ error: "Limite de 20 imagens por produto." }, { status: 400 });
      const url = await saveImage(file, "produtos");
      const image = await db.productImage.create({
        data: { productId: id, url, alt: product.name, sortOrder: product._count.images },
      });
      await audit({ userId: session.user.id, action: "product.image.add", entity: "Product", entityId: id, after: { url } });
      revalidatePath("/", "layout");
      return NextResponse.json({ image });
    }
    if (target === "category") {
      const url = await saveImage(file, "categorias");
      await db.category.update({ where: { id }, data: { imageUrl: url } });
      revalidatePath("/", "layout");
      return NextResponse.json({ url });
    }
    if (target === "brand") {
      const url = await saveImage(file, "marcas");
      await db.brand.update({ where: { id }, data: { logoUrl: url } });
      revalidatePath("/", "layout");
      return NextResponse.json({ url });
    }
    if (["banner", "instagram", "content"].includes(target)) {
      const url = await saveImage(file, target);
      return NextResponse.json({ url });
    }
    return NextResponse.json({ error: "Destino inválido" }, { status: 400 });
  } catch (e) {
    if (e instanceof UploadError) return NextResponse.json({ error: e.message }, { status: 400 });
    throw e;
  }
}
