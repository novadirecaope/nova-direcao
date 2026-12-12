"use client";

import { formDataOf } from "@/components/admin/content/action-form";
import { startTransition, useActionState } from "react";
import Link from "next/link";
import { CheckCircle2, LoaderCircle } from "lucide-react";
import { createFirstAdmin } from "@/features/setup/actions";
import type { ActionResult } from "@/lib/action-result";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";

export function SetupForm() {
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(createFirstAdmin as (p: ActionResult | null, fd: FormData) => Promise<ActionResult>, null);
  if (state?.ok) {
    return (
      <div className="mt-6 space-y-4">
        <p className="flex items-center gap-2 font-medium text-emerald-700"><CheckCircle2 className="size-5" /> Administrador criado.</p>
        <Link href="/admin/login" className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-cta font-semibold text-white hover:bg-cta-hover">Ir para o login</Link>
      </div>
    );
  }
  const fe = state && !state.ok ? (state.fieldErrors ?? {}) : {};
  return (
    <form onSubmit={(e) => { e.preventDefault(); const fd = formDataOf(e); startTransition(() => action(fd)); }} className="mt-6 space-y-4">
      <Field label="Código de configuração" htmlFor="token" error={fe.token}><Input id="token" name="token" required autoComplete="off" /></Field>
      <Field label="Seu nome" htmlFor="name" error={fe.name}><Input id="name" name="name" required /></Field>
      <Field label="E-mail (será o seu login)" htmlFor="email" error={fe.email}><Input id="email" name="email" type="email" required /></Field>
      <Field label="Senha" htmlFor="password" error={fe.password} hint="Mínimo de 10 caracteres."><Input id="password" name="password" type="password" minLength={10} required autoComplete="new-password" /></Field>
      {state && !state.ok ? <p className="text-sm text-brand-red-dark" role="alert">{state.error}</p> : null}
      <Button type="submit" disabled={pending} className="w-full">{pending ? <LoaderCircle className="size-4 animate-spin" /> : null} Criar administrador</Button>
    </form>
  );
}
