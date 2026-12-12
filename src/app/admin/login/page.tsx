import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Image from "next/image";
import { getSession } from "@/server/permissions";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Entrar no painel", robots: { index: false, follow: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const session = await getSession();
  const { next } = await searchParams;
  const safeNext = next?.startsWith("/admin") ? next : "/admin";
  if (session) redirect(safeNext);

  return (
    <main className="relative grid min-h-dvh bg-navy-900 lg:grid-cols-[1.1fr_1fr]">
      <div className="bg-blueprint pointer-events-none absolute inset-0" aria-hidden />
      <section className="relative hidden flex-col justify-between p-12 text-white lg:flex">
        <Image src="/brand/logo-nova-direcao.webp" alt="Nova Direção" width={1125} height={603} className="h-28 w-auto self-start" priority />
        <div className="max-w-md">
          <p className="eyebrow eyebrow-light">Painel administrativo</p>
          <h1 className="mt-4 font-display text-4xl font-bold italic text-white">Catálogo, pedidos e resultados em um só lugar.</h1>
        </div>
        <p className="text-sm text-white/50">Acesso restrito à equipe Nova Direção.</p>
      </section>
      <section className="relative flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl sm:p-8">
          <div className="mb-6 flex justify-center rounded-xl bg-navy-900 p-3 lg:hidden">
            <Image src="/brand/logo-nova-direcao.webp" alt="Nova Direção" width={1125} height={603} className="h-16 w-auto" priority />
          </div>
          <h2 className="text-2xl font-bold">Entrar</h2>
          <p className="mt-1 text-sm text-ink-soft">Use o e-mail e a senha cadastrados pelo administrador.</p>
          <LoginForm next={safeNext} />
        </div>
      </section>
    </main>
  );
}
