import "server-only";
import { z } from "zod";
import { db } from "@/server/db";

/**
 * Configurações editáveis pelo painel (Conteúdo e Configurações).
 * Cada chave tem um schema e um valor padrão usado até a equipe editar.
 */
export const settingSchemas = {
  contact: z.object({
    whatsapp: z.string().regex(/^\d{12,13}$/, "Use DDI + DDD + número, só dígitos"),
    whatsappDisplay: z.string(),
    email: z.string().email().or(z.literal("")),
    instagramUrl: z.string().url().or(z.literal("")),
    instagramHandle: z.string(),
    siteUrl: z.string(),
  }),
  home: z.object({
    heroTitle: z.string().min(5),
    heroSubtitle: z.string(),
    heroImageUrl: z.string(),
    highlights: z.array(z.object({ title: z.string(), text: z.string() })).length(3),
    aboutTitle: z.string(),
    aboutText: z.string(),
    ctaTitle: z.string(),
    ctaText: z.string(),
  }),
  instagram: z.object({
    profileName: z.string(),
    bio: z.string(),
  }),
  analytics: z.object({
    abandonmentHours: z.number().int().min(1).max(720),
  }),
} as const;

export type SettingKey = keyof typeof settingSchemas;
export type SettingValue<K extends SettingKey> = z.infer<(typeof settingSchemas)[K]>;

export const settingDefaults: { [K in SettingKey]: SettingValue<K> } = {
  contact: {
    whatsapp: "5581997533811",
    whatsappDisplay: "(81) 99753-3811",
    email: "",
    instagramUrl: "",
    instagramHandle: "",
    siteUrl: "",
  },
  home: {
    heroTitle: "Especialistas em direção automotiva.",
    heroSubtitle:
      "Qualidade, confiança e experiência que movimentam o Brasil. Caixas de direção, bombas e componentes para oficinas, distribuidores, lojistas e consumidores.",
    heroImageUrl: "",
    highlights: [
      { title: "+20 anos", text: "de experiência no segmento de direção automotiva" },
      { title: "Todo o Brasil", text: "atendimento em todo o território nacional" },
      { title: "Especialistas", text: "em caixas de direção automotiva" },
    ],
    aboutTitle: "Tradição técnica, estrutura própria e atuação nacional",
    aboutText:
      "A Nova Direção é uma empresa especializada no segmento de direção automotiva, com mais de 20 anos de experiência no mercado. Contamos com fábrica em Itapevi (SP) e loja física em Candeias, Jaboatão dos Guararapes (PE).",
    ctaTitle: "Precisa de uma peça de direção?",
    ctaText: "Fale com um especialista da Nova Direção e receba seu orçamento pelo WhatsApp.",
  },
  instagram: {
    profileName: "Nova Direção",
    bio: "Especialistas em direção automotiva. Fábrica em Itapevi/SP e loja em Jaboatão dos Guararapes/PE.",
  },
  analytics: { abandonmentHours: 24 },
};

export async function getSetting<K extends SettingKey>(key: K): Promise<SettingValue<K>> {
  const row = await db.siteSetting.findUnique({ where: { key } });
  if (!row) return settingDefaults[key];
  const parsed = settingSchemas[key].safeParse({ ...settingDefaults[key], ...(row.value as object) });
  return (parsed.success ? parsed.data : settingDefaults[key]) as SettingValue<K>;
}
