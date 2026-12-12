"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, RefreshCw } from "lucide-react";
import { syncInstagramNow } from "@/features/instagram/actions";
import { Button } from "@/components/ui/button";

export function InstagramSyncButton() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button
        variant="secondary"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await syncInstagramNow();
            setMsg(r.ok ? { ok: true, text: r.message ?? "Sincronizado." } : { ok: false, text: r.error });
            router.refresh();
          })
        }
      >
        {pending ? <LoaderCircle className="size-4 animate-spin" /> : <RefreshCw className="size-4" />} Sincronizar agora
      </Button>
      {msg ? <p className={msg.ok ? "text-sm text-emerald-700" : "text-sm text-brand-red-dark"}>{msg.text}</p> : null}
    </div>
  );
}
