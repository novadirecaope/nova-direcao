import { db } from "@/server/db";
import { getSetting } from "@/features/content/settings";
import { whatsappLink } from "@/lib/whatsapp";
import { Hero } from "@/components/home/hero";
import { BannerCarousel } from "@/components/home/banner-carousel";
import { CategoriesSection } from "@/components/home/categories-section";
import { FeaturedSection } from "@/components/home/featured-section";
import { AboutSection } from "@/components/home/about-section";
import { DifferentialsSection } from "@/components/home/differentials-section";
import { UnitsSection } from "@/components/home/units-section";
import { InstagramSection } from "@/components/home/instagram-section";
import { CtaSection } from "@/components/home/cta-section";

export const revalidate = 300;

export default async function HomePage() {
  const now = new Date();
  const [home, contact, instagram, categories, featured, units, posts, banners] = await Promise.all([
    getSetting("home"),
    getSetting("contact"),
    getSetting("instagram"),
    db.category.findMany({
      where: { active: true },
      orderBy: { sortOrder: "asc" },
      select: { id: true, name: true, slug: true, imageUrl: true, _count: { select: { products: { where: { active: true } } } } },
    }),
    db.product.findMany({
      where: { active: true, featured: true },
      orderBy: { updatedAt: "desc" },
      take: 8,
      select: {
        id: true, slug: true, name: true, code: true, priceCents: true, condition: true, isDemo: true,
        category: { select: { name: true } },
        brand: { select: { name: true } },
        images: { orderBy: { sortOrder: "asc" }, take: 1, select: { url: true, alt: true } },
      },
    }),
    db.unit.findMany({ orderBy: { sortOrder: "asc" } }),
    db.instagramPost.findMany({ where: { visible: true }, orderBy: [{ sortOrder: "asc" }, { postedAt: "desc" }], take: 6 }),
    db.banner.findMany({
      where: { active: true, AND: [{ OR: [{ startsAt: null }, { startsAt: { lte: now } }] }, { OR: [{ endsAt: null }, { endsAt: { gte: now } }] }] },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      take: 6,
      select: { id: true, title: true, subtitle: true, imageUrl: true, mobileImageUrl: true, linkUrl: true, linkLabel: true },
    }),
  ]);
  const wa = whatsappLink(contact.whatsapp, "Olá! Vim pelo site da Nova Direção e gostaria de solicitar um orçamento.");

  return (
    <>
      <Hero
        title={home.heroTitle}
        subtitle={home.heroSubtitle}
        imageUrl={home.heroImageUrl}
        whatsappHref={wa}
        highlights={home.highlights}
        featured={
          featured[0]
            ? { slug: featured[0].slug, name: featured[0].name, code: featured[0].code, priceCents: featured[0].priceCents, imageUrl: featured[0].images[0]?.url ?? null, category: featured[0].category.name }
            : null
        }
      />
      <BannerCarousel banners={banners} />
      <CategoriesSection categories={categories} />
      <FeaturedSection products={featured} />
      <AboutSection title={home.aboutTitle} text={home.aboutText} />
      <DifferentialsSection />
      <UnitsSection units={units} />
      <InstagramSection profileName={instagram.profileName} bio={instagram.bio} handle={contact.instagramHandle} url={contact.instagramUrl} posts={posts} />
      <CtaSection title={home.ctaTitle} text={home.ctaText} whatsappHref={wa} />
    </>
  );
}
