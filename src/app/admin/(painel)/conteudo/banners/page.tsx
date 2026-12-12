import { requirePermission } from "@/server/permissions";
import { db } from "@/server/db";
import { BannerEditor } from "@/components/admin/content/list-editors";
import { TIMEZONE } from "@/lib/dates";

export const metadata = { title: "Banners" };
const ymd = (d: Date | null) => (d ? d.toLocaleDateString("en-CA", { timeZone: TIMEZONE }) : null);

export default async function BannersPage() {
  await requirePermission("content.manage");
  const banners = await db.banner.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }] });
  const now = new Date();
  return (
    <>
      <p className="mb-4 text-sm text-ink-soft">Banners ativos aparecem em um carrossel logo abaixo do destaque principal da página inicial.</p>
      <BannerEditor
        items={banners.map((b) => ({
          id: b.id, title: b.title, subtitle: b.subtitle, imageUrl: b.imageUrl, mobileImageUrl: b.mobileImageUrl, linkUrl: b.linkUrl, linkLabel: b.linkLabel,
          sortOrder: b.sortOrder, active: b.active, startsAt: ymd(b.startsAt), endsAt: ymd(b.endsAt),
          live: b.active && (!b.startsAt || b.startsAt <= now) && (!b.endsAt || b.endsAt >= now),
        }))}
      />
    </>
  );
}
