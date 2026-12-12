import type { Metadata } from "next";
import { requireUser, can } from "@/server/permissions";
import { AdminSidebar } from "@/components/admin/sidebar";
import { ADMIN_NAV } from "@/components/admin/nav";

export const metadata: Metadata = {
  title: { default: "Painel", template: "%s | Painel Nova Direção" },
  robots: { index: false, follow: false },
};

export default async function PainelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const items = ADMIN_NAV.filter((i) => can(user.role, i.permission));
  return (
    <div className="min-h-dvh bg-surface lg:flex">
      <AdminSidebar items={items} user={{ name: user.name, email: user.email, role: user.role }} />
      <main className="min-w-0 flex-1 px-4 pb-24 pt-5 sm:px-6 lg:px-8 lg:py-8">{children}</main>
    </div>
  );
}
