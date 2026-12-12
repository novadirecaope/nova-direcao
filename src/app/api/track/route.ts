import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getSessionCookie } from "better-auth/cookies";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/server/db";
import { rateLimit } from "@/server/rate-limit";
import { BOT_UA, EVENT_TYPES, dedupeKey } from "@/features/analytics/events";

const id = z.string().regex(/^[0-9a-f-]{36}$/i);
const short = (n: number) => z.string().max(n).optional().nullable();

const bodySchema = z.object({
  visitorId: id,
  session: z.object({
    id,
    landingPath: short(300),
    referrer: short(500),
    channel: z.string().max(30),
    utmSource: short(100),
    utmMedium: short(100),
    utmCampaign: short(100),
    device: short(10),
  }),
  events: z
    .array(
      z.object({
        id,
        type: z.enum(EVENT_TYPES),
        path: z.string().max(300),
        ts: z.number().int(),
        productId: short(40),
        categoryId: short(40),
        searchTerm: short(120),
        valueCents: z.number().int().min(0).max(1_000_000_000).optional().nullable(),
        metadata: z.record(z.string(), z.unknown()).optional().nullable(),
      }),
    )
    .max(50),
});

export async function POST(req: NextRequest) {
  // Ignora robôs e a própria equipe logada no painel
  const ua = req.headers.get("user-agent") ?? "";
  if (!ua || BOT_UA.test(ua) || getSessionCookie(req)) return new NextResponse(null, { status: 204 });
  if (!(await rateLimit("track", 120, 60_000))) return new NextResponse(null, { status: 429 });

  let json: unknown;
  try { json = await req.json(); } catch { return new NextResponse(null, { status: 400 }); }
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) return new NextResponse(null, { status: 400 });
  const { visitorId, session, events } = parsed.data;
  const now = new Date();

  await db.visitor.upsert({ where: { id: visitorId }, create: { id: visitorId }, update: { lastSeenAt: now } });
  const existing = await db.visitSession.findUnique({ where: { id: session.id }, select: { visitorId: true } });
  if (existing && existing.visitorId !== visitorId) return new NextResponse(null, { status: 400 });
  if (existing) await db.visitSession.update({ where: { id: session.id }, data: { lastSeenAt: now } });
  else
    await db.visitSession.create({
      data: {
        id: session.id,
        visitorId,
        landingPath: session.landingPath,
        referrer: session.referrer,
        channel: session.channel,
        utmSource: session.utmSource,
        utmMedium: session.utmMedium,
        utmCampaign: session.utmCampaign,
        device: session.device,
      },
    });

  // Só aceita produtos/categorias que existem; datas fora de ±1 dia usam a hora do servidor
  const productIds = [...new Set(events.map((e) => e.productId).filter(Boolean) as string[])];
  const valid = new Set(productIds.length ? (await db.product.findMany({ where: { id: { in: productIds } }, select: { id: true } })).map((p) => p.id) : []);

  const data: Prisma.EventCreateManyInput[] = events
    .filter((e) => e.type !== "order_sent") // gerado só pelo servidor
    .map((e) => {
      const ts = Math.abs(e.ts - now.getTime()) < 86_400_000 ? e.ts : now.getTime();
      const productId = e.productId && valid.has(e.productId) ? e.productId : null;
      return {
        sessionId: session.id,
        type: e.type,
        path: e.path,
        productId,
        categoryId: e.categoryId ?? null,
        searchTerm: e.searchTerm?.trim().toLowerCase() || null,
        valueCents: e.valueCents ?? null,
        metadata: (e.metadata ?? undefined) as Prisma.InputJsonValue | undefined,
        dedupeKey: dedupeKey(session.id, { ...e, ts, productId: productId ?? undefined, categoryId: e.categoryId ?? undefined, searchTerm: e.searchTerm ?? undefined, metadata: e.metadata ?? undefined }),
        createdAt: new Date(ts),
      };
    })
    .filter((e) => !(["product_view", "product_click", "add_to_cart", "remove_from_cart", "update_quantity"].includes(e.type) && !e.productId));

  if (data.length) await db.event.createMany({ data, skipDuplicates: true });
  return new NextResponse(null, { status: 204 });
}
