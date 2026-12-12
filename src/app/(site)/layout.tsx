import { db } from "@/server/db";
import { getSetting } from "@/features/content/settings";
import { whatsappLink } from "@/lib/whatsapp";
import { SiteHeader } from "@/components/site/header";
import { SiteFooter } from "@/components/site/footer";
import { WhatsAppFloat } from "@/components/site/whatsapp-float";

export const revalidate = 300;

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [contact, categories, units] = await Promise.all([
    getSetting("contact"),
    db.category.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" }, select: { name: true, slug: true } }),
    db.unit.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);
  const wa = whatsappLink(contact.whatsapp, "Olá! Vim pelo site da Nova Direção e gostaria de falar com um especialista.");

  return (
    <>
      <SiteHeader whatsappHref={wa} />
      <main id="conteudo">{children}</main>
      <SiteFooter
        categories={categories}
        units={units}
        whatsappHref={wa}
        whatsappDisplay={contact.whatsappDisplay}
        instagramUrl={contact.instagramUrl}
        instagramHandle={contact.instagramHandle}
        siteUrl={contact.siteUrl}
      />
      <WhatsAppFloat href={wa} />
    </>
  );
}
