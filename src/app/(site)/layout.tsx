import { db } from "@/server/db";
import { getSetting } from "@/features/content/settings";
import { whatsappLink } from "@/lib/whatsapp";
import { SiteHeader } from "@/components/site/header";
import { SiteFooter } from "@/components/site/footer";
import { WhatsAppFloat } from "@/components/site/whatsapp-float";
import { ConsentBanner } from "@/components/site/consent-banner";
import { Tracker } from "@/components/site/tracker";

export const revalidate = 300;

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [contact, categories, units] = await Promise.all([
    getSetting("contact"),
    db.category.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" }, select: { name: true, slug: true } }),
    db.unit.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);
  const wa = whatsappLink(contact.whatsapp, "Olá! Vim pelo site da Nova Direção e gostaria de falar com um especialista.");

  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/$/, "");
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Nova Direção",
    description: "Especialistas em direção automotiva. Atendimento em todo o território nacional.",
    url: siteUrl || undefined,
    logo: siteUrl ? `${siteUrl}/brand/icon-512.png` : undefined,
    sameAs: contact.instagramUrl ? [contact.instagramUrl] : undefined,
    contactPoint: { "@type": "ContactPoint", telephone: `+${contact.whatsapp}`, contactType: "sales", areaServed: "BR", availableLanguage: "Portuguese" },
    location: units.map((u) => ({
      "@type": "Place",
      name: `Nova Direção — ${u.name}`,
      address: { "@type": "PostalAddress", streetAddress: u.address ?? undefined, addressLocality: u.city, addressRegion: u.state, postalCode: u.zipCode ?? undefined, addressCountry: "BR" },
    })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2">Pular para o conteúdo</a>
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
      <ConsentBanner />
      <Tracker gtmId={process.env.NEXT_PUBLIC_GTM_ID} />
    </>
  );
}
