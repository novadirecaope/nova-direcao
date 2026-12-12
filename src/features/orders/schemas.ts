import { z } from "zod";

const opt = (max: number) => z.string().trim().max(max).optional().nullable().transform((v) => (v ? v : null));

export const createOrderSchema = z.object({
  items: z
    .array(z.object({ productId: z.string().min(1).max(40), quantity: z.number().int().min(1).max(999), notes: opt(300) }))
    .min(1, "Carrinho vazio")
    .max(60, "Muitos itens no carrinho"),
  notes: opt(1000),
  customerName: opt(100),
  customerPhone: z
    .string()
    .trim()
    .max(20)
    .optional()
    .nullable()
    .transform((v) => (v ? v.replace(/[^\d+()\s-]/g, "") : null)),
  // anti-spam
  website: z.string().max(0).optional().default(""),
  startedAt: z.number().int().optional(),
  // atribuição (opcional; só existe com consentimento de analytics)
  visitorId: opt(64),
  sessionId: opt(64),
  cartId: opt(40),
  channel: opt(40),
  utmSource: opt(100),
  utmMedium: opt(100),
  utmCampaign: opt(100),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
