import { requirePermission } from "@/server/permissions";
import { db } from "@/server/db";
import { UnitEditor } from "@/components/admin/content/list-editors";

export const metadata = { title: "Unidades" };

export default async function UnitsPage() {
  await requirePermission("content.manage");
  const units = await db.unit.findMany({ orderBy: { sortOrder: "asc" } });
  return <UnitEditor items={units.map((u) => ({ id: u.id, name: u.name, kind: u.kind, address: u.address, district: u.district, city: u.city, state: u.state, zipCode: u.zipCode, phone: u.phone, hours: u.hours, mapUrl: u.mapUrl, sortOrder: u.sortOrder }))} />;
}
