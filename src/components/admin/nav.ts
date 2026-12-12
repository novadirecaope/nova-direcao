import type { Permission } from "@/server/permissions";

export type NavItem = { href: string; label: string; icon: string; permission: Permission };

/** Itens do menu do painel. Cada etapa adiciona aqui as áreas que ficam prontas. */
export const ADMIN_NAV: NavItem[] = [
  { href: "/admin", label: "Dashboard", icon: "LayoutDashboard", permission: "dashboard.view" },
];
