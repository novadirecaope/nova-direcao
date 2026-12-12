import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Image from "next/image";
import { db } from "@/server/db";
import { SetupForm } from "./setup-form";

export const metadata: Metadata = { title: "Primeiro acesso", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function FirstAccessPage() {
  // Some assim que existir qualquer usuário, ou se não houver SETUP_TOKEN
  if (!process.env.SETUP_TOKEN || (await db.user.count()) > 0) notFound();
  return (
    <main className="relative grid min-h-dvh place-items-center bg-navy-900 p-4">
      <div className="bg-blueprint pointer-events-none absolute inset-0" aria-hidden />
      <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl sm:p-8">
        <div className="mb-6 flex justify-center rounded-xl bg-navy-900 p-3">
          <Image src="/brand/logo-nova-direcao.webp" alt="Nova Direção" width={1125} height={603} className="h-16 w-auto" priority />
        </div>
        <h1 className="text-2xl font-bold">Criar o administrador</h1>
        <p className="mt-1 text-sm text-ink-soft">Esta tela só aparece uma vez. Use o código de configuração (SETUP_TOKEN) cadastrado na Vercel.</p>
        <SetupForm />
      </div>
    </main>
  );
}
