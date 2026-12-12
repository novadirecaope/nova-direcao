import { Package, ClipboardList, Tags, FlaskConical } from "lucide-react";
import { requirePermission } from "@/server/permissions";
import { db } from "@/server/db";
import { PageHeader } from "@/components/admin/page-header";
import { Card } from "@/components/ui/card";

export const metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const user = await requirePermission("dashboard.view");
  const [products, demo, categories, orders] = await Promise.all([
    db.product.count({ where: { active: true } }),
    db.product.count({ where: { isDemo: true } }),
    db.category.count({ where: { active: true } }),
    db.order.count(),
  ]);

  const stats = [
    { label: "Produtos ativos", value: products, icon: Package },
    { label: "Produtos de exemplo", value: demo, icon: FlaskConical },
    { label: "Categorias", value: categories, icon: Tags },
    { label: "Pedidos recebidos", value: orders, icon: ClipboardList },
  ];

  return (
    <>
      <PageHeader title={`Olá, ${user.name.split(" ")[0]}`} description="Visão geral do catálogo e dos pedidos." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {stats.map((s) => (
          <Card key={s.label} className="p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-ink-soft sm:text-sm">{s.label}</p>
              <s.icon className="size-4 text-navy-400" />
            </div>
            <p className="mt-2 font-display text-3xl font-bold text-navy-900">{s.value.toLocaleString("pt-BR")}</p>
          </Card>
        ))}
      </div>
    </>
  );
}
