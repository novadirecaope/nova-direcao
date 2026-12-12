"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  ["/admin/conteudo", "Página inicial e contatos"],
  ["/admin/conteudo/paginas", "Páginas"],
  ["/admin/conteudo/unidades", "Unidades"],
  ["/admin/conteudo/banners", "Banners"],
  ["/admin/conteudo/instagram", "Instagram"],
] as const;

export function ContentTabs() {
  const pathname = usePathname();
  return (
    <nav className="-mx-4 mb-6 flex gap-1 overflow-x-auto border-b border-line px-4 sm:mx-0 sm:px-0" aria-label="Seções de conteúdo">
      {TABS.map(([href, label]) => {
        const active = href === "/admin/conteudo" ? pathname === href : pathname.startsWith(href);
        return (
          <Link key={href} href={href} className={cn("-mb-px whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-medium", active ? "border-navy-900 text-navy-900" : "border-transparent text-ink-soft hover:text-navy-900")}>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
