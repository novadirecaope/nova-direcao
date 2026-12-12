"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import * as Icons from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import type { NavItem } from "./nav";

function Icon({ name, className }: { name: string; className?: string }) {
  const Cmp = (Icons as unknown as Record<string, React.ComponentType<{ className?: string }>>)[name] ?? Icons.Circle;
  return <Cmp className={className} />;
}

function isActive(pathname: string, href: string) {
  return href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
}

export function AdminSidebar({ items, user }: { items: NavItem[]; user: { name: string; email: string; role: string } }) {
  const pathname = usePathname();
  const router = useRouter();

  async function signOut() {
    await authClient.signOut();
    router.replace("/admin/login");
    router.refresh();
  }

  return (
    <>
      {/* Desktop */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col bg-navy-900 text-white lg:flex">
        <div className="bg-diagonals border-b border-white/10 p-5">
          <Image src="/brand/logo-nova-direcao.webp" alt="Nova Direção" width={1125} height={603} className="h-14 w-auto" />
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto p-3" aria-label="Menu do painel">
          {items.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition",
                  active ? "bg-white/10 text-white" : "text-white/65 hover:bg-white/5 hover:text-white",
                )}
              >
                {active ? <span className="absolute inset-y-2 left-0 w-[3px] rounded-full bg-brand-red" /> : null}
                <Icon name={item.icon} className="size-[18px]" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-white/10 p-4">
          <p className="truncate text-sm font-semibold">{user.name}</p>
          <p className="truncate text-xs text-white/50">{user.email}</p>
          <div className="mt-3 flex items-center justify-between">
            <span className="rounded bg-white/10 px-2 py-0.5 text-[11px] font-semibold tracking-wide">{user.role}</span>
            <button onClick={signOut} className="flex items-center gap-1.5 text-xs text-white/60 transition hover:text-white">
              <Icons.LogOut className="size-3.5" /> Sair
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile: barra superior + navegação inferior */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between bg-navy-900 px-4 lg:hidden">
        <Image src="/brand/logo-nova-direcao.webp" alt="Nova Direção" width={1125} height={603} className="h-9 w-auto" />
        <button onClick={signOut} className="flex items-center gap-1.5 text-sm text-white/80" aria-label="Sair">
          <Icons.LogOut className="size-4" /> Sair
        </button>
      </header>
      <nav
        className="fixed inset-x-0 bottom-0 z-30 flex overflow-x-auto border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
        aria-label="Menu do painel"
      >
        {items.map((item) => {
          const active = isActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex min-w-[72px] flex-1 flex-col items-center gap-1 px-2 py-2 text-[11px] font-medium",
                active ? "text-brand-red-dark" : "text-ink-soft",
              )}
            >
              <Icon name={item.icon} className="size-5" />
              <span className="whitespace-nowrap">{item.label.split(" ")[0]}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
