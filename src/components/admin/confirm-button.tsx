"use client";

import { useState, useTransition } from "react";
import { LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";

/** Botão de ação destrutiva com confirmação em dois cliques (sem diálogos do navegador). */
export function ConfirmButton({
  onConfirm,
  children,
  confirmLabel = "Confirmar exclusão",
  className,
  onDone,
}: {
  onConfirm: () => Promise<{ ok: boolean; error?: string; message?: string }>;
  children: React.ReactNode;
  confirmLabel?: string;
  className?: string;
  onDone?: (result: { ok: boolean; error?: string; message?: string }) => void;
}) {
  const [armed, setArmed] = useState(false);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <span className="inline-flex flex-col items-end">
      <span className="inline-flex items-center gap-1">
        {armed ? (
          <>
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  const r = await onConfirm();
                  setArmed(false);
                  setError(r.ok ? null : (r.error ?? "Erro"));
                  onDone?.(r);
                })
              }
              className="inline-flex items-center gap-1 rounded-lg bg-brand-red px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-brand-red-dark"
            >
              {pending ? <LoaderCircle className="size-3 animate-spin" /> : null}
              {confirmLabel}
            </button>
            <button type="button" onClick={() => setArmed(false)} className="rounded-lg px-2 py-1.5 text-xs text-ink-soft hover:bg-surface">
              Cancelar
            </button>
          </>
        ) : (
          <button type="button" onClick={() => setArmed(true)} className={cn(className)}>
            {children}
          </button>
        )}
      </span>
      {error ? <span className="mt-1 max-w-64 text-right text-xs text-brand-red-dark">{error}</span> : null}
    </span>
  );
}
