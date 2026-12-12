"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { CheckCircle2, ImagePlus, LoaderCircle } from "lucide-react";
import type { ActionResult } from "@/lib/action-result";
import { Button } from "@/components/ui/button";

type Action = (prev: ActionResult, fd: FormData) => Promise<ActionResult>;

/**
 * Lê o formulário no envio. Enviamos por onSubmit (e não pela prop action) porque o React 19
 * limpa o formulário após uma action, o que apagaria o que a pessoa digitou quando há erro.
 */
export function formDataOf(e: React.FormEvent<HTMLFormElement>) {
  return new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
}

/** Estado de um formulário com Server Action: erros por campo, mensagem e callback de sucesso. */
export function useFormAction(action: Action, onSuccess?: () => void) {
  const router = useRouter();
  const [state, run, pending] = useActionState<ActionResult, FormData>(action, { ok: true });
  const submitted = useRef(false);
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (submitted.current && !pending) {
      submitted.current = false;
      if (state.ok) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setDone(true);
        router.refresh();
        onSuccess?.();
      }
    }
  }, [state, pending, router, onSuccess]);
  const fe = state.ok ? {} : (state.fieldErrors ?? {});
  return {
    state,
    pending,
    fe,
    done,
    onSubmit: (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      submitted.current = true;
      setDone(false);
      const fd = formDataOf(e);
      startTransition(() => run(fd));
    },
  };
}

export function FormFooter({ pending, state, done, label = "Salvar alterações", children }: { pending: boolean; state: ActionResult; done: boolean; label?: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button type="submit" disabled={pending}>
        {pending ? <LoaderCircle className="size-4 animate-spin" /> : null} {label}
      </Button>
      {children}
      {!state.ok ? <p className="text-sm text-brand-red-dark" role="alert">{state.error}</p> : null}
      {state.ok && done && state.message ? (
        <p className="flex items-center gap-1.5 text-sm text-emerald-700" role="status">
          <CheckCircle2 className="size-4" /> {state.message}
        </p>
      ) : null}
    </div>
  );
}

/** Campo de imagem: envia para /api/admin/upload e guarda a URL em um input oculto. */
export function ImageField({ name, target, defaultValue, label, hint, error, aspect = "aspect-[16/7]" }: { name: string; target: "banner" | "instagram" | "content"; defaultValue?: string | null; label: string; hint?: string; error?: string; aspect?: string }) {
  const [url, setUrl] = useState(defaultValue ?? "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  async function upload(f?: File) {
    if (!f) return;
    setBusy(true);
    setErr(null);
    const fd = new FormData();
    fd.set("file", f);
    fd.set("target", target);
    const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
    const json = await res.json().catch(() => ({}));
    if (res.ok && json.url) setUrl(json.url);
    else setErr(json.error ?? "Falha no envio da imagem.");
    setBusy(false);
  }

  return (
    <div>
      <p className="mb-1.5 text-sm font-medium text-navy-900">{label}</p>
      <input type="hidden" name={name} value={url} />
      <button
        type="button"
        onClick={() => input.current?.click()}
        className={`relative flex w-full items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-line bg-surface text-sm text-ink-soft hover:border-navy-500 ${aspect}`}
      >
        {url ? <Image src={url} alt="" fill sizes="480px" className="object-cover" /> : null}
        <span className={`relative z-10 inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 ${url ? "bg-white/90 text-ink shadow" : ""}`}>
          {busy ? <LoaderCircle className="size-4 animate-spin" /> : <ImagePlus className="size-4" />} {url ? "Trocar imagem" : "Enviar imagem"}
        </span>
      </button>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/avif" hidden onChange={(e) => upload(e.target.files?.[0])} />
      {hint && !(err || error) ? <p className="mt-1.5 text-xs text-ink-soft">{hint}</p> : null}
      {err || error ? <p className="mt-1.5 text-sm text-brand-red-dark">{err ?? error}</p> : null}
    </div>
  );
}
