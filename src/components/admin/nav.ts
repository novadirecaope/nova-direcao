import type { Permission } from "@/server/permissions";

export type NavItem = { href: string; label: string; icon: string; permission: Permission };

/** Itens do menu do painel. Cada etapa adiciona aqui as áreas que ficam prontas. */
export const ADMIN_NAV: NavItem[] = [
  { href: "/admin", label: "Dashboard", icon: "LayoutDashboard", permission: "dashboard.view" },
  { href: "/admin/pedidos", label: "Pedidos", icon: "ClipboardList", permission: "orders.view" },
  { href: "/admin/analytics", label: "Analytics", icon: "ChartNoAxesColumn", permission: "analytics.view" },
  { href: "/admin/carrinhos", label: "Carrinhos abandonados", icon: "ShoppingCart", permission: "analytics.view" },
  { href: "/admin/produtos", label: "Produtos", icon: "Package", permission: "catalog.view" },
  { href: "/admin/categorias", label: "Categorias", icon: "Tags", permission: "catalog.manage" },
  { href: "/admin/marcas", label: "Marcas", icon: "BadgeCheck", permission: "catalog.manage" },
  { href: "/admin/relatorios", label: "Relatórios", icon: "FileSpreadsheet", permission: "reports.view" },
  { href: "/admin/conteudo", label: "Conteúdo", icon: "PanelsTopLeft", permission: "content.manage" },
  { href: "/admin/usuarios", label: "Usuários", icon: "Users", permission: "users.manage" },
  { href: "/admin/configuracoes", label: "Configurações", icon: "Settings", permission: "settings.manage" },
];
