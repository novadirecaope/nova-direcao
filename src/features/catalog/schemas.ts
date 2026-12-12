import { z } from "zod";

/** Converte "1.234,56" / "1234.56" / "1234" em centavos. Vazio = null. */
export function parsePriceToCents(raw: unknown): number | null | typeof NaN {
  const s = String(raw ?? "").trim().replace(/[R$\s]/g, "");
  if (!s) return null;
  const normalized = s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : s;
  const n = Number(normalized);
  if (!Number.isFinite(n) || n < 0) return NaN;
  return Math.round(n * 100);
}

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Máximo de ${max} caracteres`)
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional();

const currentYear = new Date().getFullYear() + 1;

export const vehicleApplicationSchema = z
  .object({
    make: z.string().trim().min(1, "Informe a montadora").max(60),
    model: z.string().trim().min(1, "Informe o modelo").max(80),
    yearFrom: z.coerce.number().int().min(1950).max(currentYear).nullable().optional(),
    yearTo: z.coerce.number().int().min(1950).max(currentYear).nullable().optional(),
    engine: optionalText(60),
    notes: optionalText(200),
  })
  .refine((a) => !a.yearFrom || !a.yearTo || a.yearFrom <= a.yearTo, {
    message: "Ano inicial maior que o final",
    path: ["yearTo"],
  });

export const productSchema = z.object({
  name: z.string().trim().min(3, "Nome muito curto").max(160),
  code: z
    .string()
    .trim()
    .min(1, "Informe o código")
    .max(60)
    .regex(/^[A-Za-z0-9._\-/ ]+$/, "Use letras, números, ponto, hífen, barra ou espaço"),
  slug: z
    .string()
    .trim()
    .max(180)
    .regex(/^[a-z0-9-]*$/, "Use apenas letras minúsculas, números e hífen")
    .optional(),
  categoryId: z.string().min(1, "Escolha a categoria"),
  brandId: z.string().transform((v) => (v ? v : null)).nullable().optional(),
  condition: z.enum(["NOVO", "REMANUFATURADO", "USADO"]),
  warranty: optionalText(300),
  priceCents: z
    .number()
    .int()
    .nonnegative()
    .max(100_000_000)
    .nullable()
    .refine((v) => !Number.isNaN(v), "Preço inválido"),
  shortDescription: optionalText(300),
  description: optionalText(10000),
  active: z.boolean(),
  featured: z.boolean(),
  seoTitle: optionalText(70),
  seoDescription: optionalText(170),
  applications: z.array(vehicleApplicationSchema).max(200),
});

export type ProductInput = z.infer<typeof productSchema>;

export const categorySchema = z.object({
  name: z.string().trim().min(2, "Nome muito curto").max(80),
  slug: z.string().trim().max(100).regex(/^[a-z0-9-]*$/, "Use apenas letras minúsculas, números e hífen").optional(),
  description: optionalText(500),
  sortOrder: z.coerce.number().int().min(0).max(999),
  active: z.boolean(),
});

export const brandSchema = z.object({
  name: z.string().trim().min(1, "Informe o nome").max(80),
  slug: z.string().trim().max(100).regex(/^[a-z0-9-]*$/, "Use apenas letras minúsculas, números e hífen").optional(),
  active: z.boolean(),
});
